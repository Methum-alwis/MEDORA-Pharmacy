package com.pharmacy.management.service;

import com.pharmacy.management.dto.ProfileUpdateRequest;
import com.pharmacy.management.dto.UserAdminDto;
import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.exception.ResourceNotFoundException;
import com.pharmacy.management.exception.ValidationException;
import org.springframework.dao.DataIntegrityViolationException;
import com.pharmacy.management.repository.RoleRepository;
import com.pharmacy.management.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * UserService — profile management and admin user management
 * (US-08, US-09, US-10, US-11, US-12).
 */
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final ActivityLogService activityLogService;

    // ── Profile operations (US-08 / US-09) ───────────────────────────────

    public User getUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
    }

    @Transactional
    public User updateProfile(String username, ProfileUpdateRequest request) {
        User user = getUserByUsername(username);

        // Email uniqueness check (excluding current user)
        userRepository.findByEmail(request.getEmail()).ifPresent(other -> {
            if (!other.getId().equals(user.getId())) {
                throw new ValidationException("Email '" + request.getEmail() + "' is already in use.");
            }
        });

        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());

        // Password change — verify current password first (US-06 / US-09)
        if (request.getNewPassword() != null && !request.getNewPassword().isBlank()) {
            if (request.getCurrentPassword() == null || request.getCurrentPassword().isBlank()) {
                throw new ValidationException("Current password is required to set a new password.");
            }
            if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
                throw new ValidationException("Current password is incorrect.");
            }
            if (request.getNewPassword().length() < 6) {
                throw new ValidationException("New password must be at least 6 characters.");
            }
            if (!request.getNewPassword().equals(request.getConfirmNewPassword())) {
                throw new ValidationException("New passwords do not match.");
            }
            user.setPassword(passwordEncoder.encode(request.getNewPassword()));
            activityLogService.log(user, "PASSWORD_CHANGE", "User changed their password");
        }

        User saved = userRepository.save(user);
        activityLogService.log(saved, "PROFILE_UPDATE", "User updated their profile");
        return saved;
    }

    // ── Admin user management (US-03 / US-07 / US-08 / US-09) ─────────────

    public List<UserAdminDto> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .map(UserAdminDto::from)
                .collect(Collectors.toList());
    }

    public List<UserAdminDto> getAllStaffUsers() {
        return userRepository.findAll()
                .stream()
                .filter(user -> user.getRole() != null
                        && user.getRole().getName() != Role.RoleName.CUSTOMER)
                .map(UserAdminDto::from)
                .collect(Collectors.toList());
    }

    /**
     * Search and filter registered users by query, role, and active status (US-09).
     */
    public List<UserAdminDto> searchUsers(String query, String role, String status) {
        String cleanQuery = (query != null) ? query.trim().toLowerCase() : null;
        String cleanRole = (role != null && !role.isBlank() && !"ALL".equalsIgnoreCase(role.trim()))
                ? role.trim().toUpperCase() : null;
        String cleanStatus = (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status.trim()))
                ? status.trim().toUpperCase() : null;

        return userRepository.findAll().stream()
                .filter(u -> {
                    if (cleanQuery != null && !cleanQuery.isEmpty()) {
                        boolean matchUsername = u.getUsername() != null && u.getUsername().toLowerCase().contains(cleanQuery);
                        boolean matchFullName = u.getFullName() != null && u.getFullName().toLowerCase().contains(cleanQuery);
                        boolean matchEmail = u.getEmail() != null && u.getEmail().toLowerCase().contains(cleanQuery);
                        if (!matchUsername && !matchFullName && !matchEmail) {
                            return false;
                        }
                    }
                    if (cleanRole != null) {
                        String userRole = (u.getRole() != null && u.getRole().getName() != null)
                                ? u.getRole().getName().name() : "";
                        if (!cleanRole.equalsIgnoreCase(userRole)) {
                            return false;
                        }
                    }
                    if (cleanStatus != null) {
                        if ("ACTIVE".equalsIgnoreCase(cleanStatus) && !u.isActive()) {
                            return false;
                        }
                        if ("INACTIVE".equalsIgnoreCase(cleanStatus) && u.isActive()) {
                            return false;
                        }
                    }
                    return true;
                })
                .map(UserAdminDto::from)
                .sorted((a, b) -> Long.compare(a.getId() != null ? a.getId() : 0, b.getId() != null ? b.getId() : 0))
                .collect(Collectors.toList());
    }

    @Transactional
    public void activateUser(Long id, User adminUser) {
        User target = getUserById(id);
        target.setActive(true);
        userRepository.saveAndFlush(target);
        activityLogService.log(adminUser, "USER_ACTIVATED",
                "Admin activated user: " + target.getUsername());
    }

    @Transactional
    public void deactivateUser(Long id, User adminUser) {
        User target = getUserById(id);
        if (target.getUsername().equalsIgnoreCase(adminUser.getUsername())) {
            throw new ValidationException("You cannot deactivate your own account.");
        }
        if (target.getRole() != null
                && target.getRole().getName() == Role.RoleName.ADMIN
                && target.isActive()
                && userRepository.countByRole_NameAndActiveTrue(Role.RoleName.ADMIN) <= 1) {
            throw new ValidationException("The last active administrator cannot be deactivated.");
        }
        target.setActive(false);
        userRepository.saveAndFlush(target);
        activityLogService.log(adminUser, "USER_DEACTIVATED",
                "Admin deactivated user: " + target.getUsername());
    }

    @Transactional
    public void deleteUser(Long id, User adminUser) {
        User target = getUserById(id);
        if (target.getUsername().equalsIgnoreCase(adminUser.getUsername())) {
            throw new ValidationException("You cannot delete your currently logged-in account.");
        }
        if (target.getRole() != null
                && target.getRole().getName() == Role.RoleName.ADMIN
                && target.isActive()
                && userRepository.countByRole_NameAndActiveTrue(Role.RoleName.ADMIN) <= 1) {
            throw new ValidationException("The last active administrator cannot be deleted.");
        }

        activityLogService.log(adminUser, "USER_DELETED",
                "Admin permanently deleted user: " + target.getUsername());
        try {
            activityLogService.clearUserReference(target.getId());
            userRepository.delete(target);
            userRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ValidationException(
                    "This user cannot be deleted because existing business records still reference the account.");
        }
    }

    /**
     * Admin assigns user role. Supported roles: CUSTOMER, ADMIN, PHARMACIST, CASHIER (US-03).
     */
    @Transactional
    public void assignRole(Long userId, String roleName, User adminUser) {
        User target = getUserById(userId);
        if (target.getUsername().equalsIgnoreCase(adminUser.getUsername())) {
            throw new ValidationException("You cannot change your own role as an Administrator.");
        }
        if (roleName == null || roleName.isBlank()) {
            throw new ValidationException("Role is required.");
        }
        Role.RoleName roleEnum;
        try {
            roleEnum = Role.RoleName.valueOf(roleName.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ValidationException("Invalid role: " + roleName);
        }

        // Prevent demoting the last active administrator
        if (target.getRole() != null
                && target.getRole().getName() == Role.RoleName.ADMIN
                && roleEnum != Role.RoleName.ADMIN
                && target.isActive()
                && userRepository.countByRole_NameAndActiveTrue(Role.RoleName.ADMIN) <= 1) {
            throw new ValidationException("Cannot change the role of the last active administrator.");
        }

        Role role = roleRepository.findByName(roleEnum)
                .orElseThrow(() -> new ValidationException("Role not found: " + roleName));

        if (roleEnum == Role.RoleName.CUSTOMER) {
            throw new ValidationException("Customer role cannot be assigned via staff directory management.");
        }

        target.setRole(role);
        userRepository.saveAndFlush(target);
        activityLogService.log(adminUser, "ROLE_ASSIGNED",
                "Admin assigned role " + roleEnum.name() + " to user: " + target.getUsername());
    }

    @Transactional
    public void adminUpdateUser(Long id, String fullName, String email, String phone, User adminUser) {
        User target = getUserById(id);
        if (fullName == null || fullName.isBlank()) {
            throw new ValidationException("Full name is required.");
        }
        if (email == null || email.isBlank()) {
            throw new ValidationException("Email is required.");
        }

        String cleanEmail = email.trim().toLowerCase();
        userRepository.findByEmail(cleanEmail).ifPresent(other -> {
            if (!other.getId().equals(target.getId())) {
                throw new ValidationException("Email '" + cleanEmail + "' is already in use by another account.");
            }
        });

        target.setFullName(fullName.trim());
        target.setEmail(cleanEmail);
        target.setPhone(phone != null ? phone.trim() : null);
        userRepository.save(target);
        activityLogService.log(adminUser, "USER_UPDATED",
                "Admin updated user details for: " + target.getUsername());
    }
}
