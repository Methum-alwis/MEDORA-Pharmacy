package com.pharmacy.management.service;

import com.pharmacy.management.dto.RegisterRequest;
import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.RoleRepository;
import com.pharmacy.management.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Handles registration, login tracking, logout logging,
 * and password reset (US-01, US-02, US-03, US-04, US-05).
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final ActivityLogService activityLogService;

    /**
     * Registers a new user with a default CUSTOMER role (US-01).
     * Public registration cannot grant privileged staff roles.
     */
    @Transactional
    public User register(RegisterRequest request) {
        // Validate uniqueness
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new ValidationException("Username '" + request.getUsername() + "' is already taken.");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ValidationException("Email '" + request.getEmail() + "' is already registered.");
        }
        if (request.getPassword() == null || request.getPassword().length() < 6) {
            throw new ValidationException("Password must be at least 6 characters.");
        }
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new ValidationException("Passwords do not match.");
        }

        // Public registration strictly assigns CUSTOMER role (US-01)
        Role.RoleName roleName = Role.RoleName.CUSTOMER;
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new ValidationException("Role not found: " + roleName));

        // Build and persist user (password BCrypt-hashed — US-04/US-05)
        User user = User.builder()
                .username(request.getUsername().trim())
                .fullName(request.getFullName().trim())
                .email(request.getEmail().trim().toLowerCase())
                .phone(request.getPhone() != null ? request.getPhone().trim() : null)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(role)
                .active(true)
                .build();

        User saved = userRepository.save(user);
        activityLogService.log(saved, "REGISTER", "New user registered: " + saved.getUsername());
        return saved;
    }

    /**
     * Admin creates a staff account directly with specified staff role (US-01 / US-03).
     * Allowed staff roles: ADMIN, PHARMACIST, CASHIER.
     */
    @Transactional
    public User createStaffUser(RegisterRequest request, String roleName, User adminUser) {
        if (roleName == null || roleName.isBlank()) {
            throw new ValidationException("Staff role is required.");
        }

        Role.RoleName staffRoleEnum;
        try {
            staffRoleEnum = Role.RoleName.valueOf(roleName.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ValidationException("Invalid staff role: " + roleName);
        }

        if (staffRoleEnum == Role.RoleName.CUSTOMER) {
            throw new ValidationException("Customer accounts cannot be created from the staff administration directory.");
        }

        // Validate uniqueness
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new ValidationException("Username '" + request.getUsername() + "' is already taken.");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ValidationException("Email '" + request.getEmail() + "' is already registered.");
        }
        if (request.getPassword() == null || request.getPassword().length() < 6) {
            throw new ValidationException("Password must be at least 6 characters.");
        }
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new ValidationException("Passwords do not match.");
        }

        Role role = roleRepository.findByName(staffRoleEnum)
                .orElseThrow(() -> new ValidationException("Role not found: " + staffRoleEnum));

        User staffUser = User.builder()
                .username(request.getUsername().trim())
                .fullName(request.getFullName().trim())
                .email(request.getEmail().trim().toLowerCase())
                .phone(request.getPhone() != null ? request.getPhone().trim() : null)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(role)
                .active(true)
                .build();

        User saved = userRepository.save(staffUser);
        activityLogService.log(adminUser, "STAFF_CREATED",
                "Admin created staff account for user: " + saved.getUsername() + " with role: " + staffRoleEnum.name());
        return saved;
    }

    /**
     * Records login timestamp and logs the event (US-14).
     * Resolves authenticated user's role dynamically and records:
     * User ID, Username, Full Name, Email, Role, Action, Description, IP Address, Date & Time.
     * Called after Spring Security validates credentials.
     */
    @Transactional
    public void recordLogin(String username, HttpServletRequest request) {
        userRepository.findByUsernameOrEmail(username, username).ifPresent(user -> {
            user.setLastLogin(LocalDateTime.now());
            userRepository.save(user);

            String roleName = (user.getRole() != null && user.getRole().getName() != null)
                    ? user.getRole().getName().name()
                    : "USER";
            String roleTitle = formatRoleTitle(roleName);
            String description = roleTitle + " logged in successfully";

            activityLogService.log(user, "LOGIN", description, request);
        });
    }

    /**
     * Logs logout event with dynamic role and user info (US-03 / US-14).
     */
    @Transactional
    public void recordLogout(String username, HttpServletRequest request) {
        userRepository.findByUsernameOrEmail(username, username).ifPresent(user -> {
            String roleName = (user.getRole() != null && user.getRole().getName() != null)
                    ? user.getRole().getName().name()
                    : "USER";
            String roleTitle = formatRoleTitle(roleName);
            String description = roleTitle + " logged out successfully";

            activityLogService.log(user, "LOGOUT", description, request);
        });
    }

    private String formatRoleTitle(String roleName) {
        if (roleName == null || roleName.isBlank()) {
            return "User";
        }
        String lower = roleName.trim().toLowerCase();
        return Character.toUpperCase(lower.charAt(0)) + lower.substring(1);
    }

    /**
     * Generates a password-reset token for the given email (US-05).
     * In a real system this would email the token; here it returns it for admin use.
     */
    @Transactional
    public String generateResetToken(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ValidationException("No account found for: " + email));

        String token = UUID.randomUUID().toString().replace("-", "");
        user.setResetToken(token);
        user.setResetTokenExpiry(LocalDateTime.now().plusHours(2));
        userRepository.save(user);
        return token;
    }

    /**
     * Resets the password using a valid token (US-05 / US-06).
     */
    @Transactional
    public void resetPassword(String token, String newPassword, String confirmPassword) {
        if (newPassword == null || newPassword.length() < 6) {
            throw new ValidationException("Password must be at least 6 characters.");
        }
        if (!newPassword.equals(confirmPassword)) {
            throw new ValidationException("Passwords do not match.");
        }
        User user = userRepository.findByResetToken(token)
                .orElseThrow(() -> new ValidationException("Invalid or expired reset token."));

        if (user.getResetTokenExpiry() == null ||
                LocalDateTime.now().isAfter(user.getResetTokenExpiry())) {
            throw new ValidationException("Reset token has expired.");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);
        activityLogService.log(user, "PASSWORD_RESET", "Password reset via token");
    }

    /**
     * Admin-initiated password reset — sets a new password directly (US-05 / US-06).
     */
    @Transactional
    public void adminResetPassword(Long userId, String newPassword, User adminUser) {
        if (newPassword == null || newPassword.length() < 6) {
            throw new ValidationException("Password must be at least 6 characters.");
        }
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new ValidationException("User not found."));
        target.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(target);
        activityLogService.log(adminUser, "ADMIN_PASSWORD_RESET",
                "Admin reset password for user: " + target.getUsername());
    }
}
