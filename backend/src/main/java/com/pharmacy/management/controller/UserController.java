package com.pharmacy.management.controller;

import com.pharmacy.management.dto.ProfileUpdateRequest;
import com.pharmacy.management.dto.RegisterRequest;
import com.pharmacy.management.dto.UserAdminDto;
import com.pharmacy.management.entity.ActivityLog;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.service.ActivityLogService;
import com.pharmacy.management.service.AuthService;
import com.pharmacy.management.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.util.List;

/**
 * UserController — profile management and admin user management
 * (US-08, US-09, US-10, US-11, US-12).
 */
@Controller
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final AuthService authService;
    private final ActivityLogService activityLogService;

    // ── Dashboard (US-07 — role-aware landing) ────────────────────────────

    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyRole('ADMIN', 'PHARMACIST', 'CASHIER')")
    public String dashboard(Authentication auth, Model model) {
        User currentUser = userService.getUserByUsername(auth.getName());
        List<ActivityLog> recentLogs = activityLogService.getRecentLogs();
        model.addAttribute("user", currentUser);
        model.addAttribute("recentLogs", recentLogs);
        return "dashboard";
    }

    @GetMapping("/admin/dashboard")
    @PreAuthorize("hasRole('ADMIN')")
    public String adminDashboard(Authentication auth, Model model) {
        User currentUser = userService.getUserByUsername(auth.getName());
        model.addAttribute("user", currentUser);
        model.addAttribute("recentLogs", activityLogService.getRecentLogs());
        return "dashboard";
    }

    // ── Profile (US-08 / US-09) ───────────────────────────────────────────

    @GetMapping("/profile")
    public String profilePage(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken || "anonymousUser".equals(auth.getName())) {
            return "redirect:/login";
        }
        if (auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"))) {
            return "redirect:/admin/profile";
        }
        if (auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_PHARMACIST"))) {
            return "redirect:/pharmacist/profile";
        }
        if (auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_CASHIER"))) {
            return "redirect:/cashier/profile";
        }
        if (auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_CUSTOMER"))) {
            return "redirect:/customer/profile";
        }
        return "redirect:/login";
    }

    @PostMapping("/profile")
    public String updateProfile(@Valid @ModelAttribute("profileUpdateRequest") ProfileUpdateRequest request,
                                BindingResult bindingResult,
                                Authentication auth,
                                Model model,
                                RedirectAttributes redirectAttributes) {
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken || "anonymousUser".equals(auth.getName())) {
            return "redirect:/login";
        }
        if (auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"))) {
            return updateRoleProfile(request, bindingResult, auth, model, redirectAttributes, "admin/profile", "/admin/profile");
        }
        if (auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_PHARMACIST"))) {
            return updateRoleProfile(request, bindingResult, auth, model, redirectAttributes, "pharmacist/profile", "/pharmacist/profile");
        }
        if (auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_CASHIER"))) {
            return updateRoleProfile(request, bindingResult, auth, model, redirectAttributes, "cashier/profile", "/cashier/profile");
        }
        if (auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_CUSTOMER"))) {
            return updateRoleProfile(request, bindingResult, auth, model, redirectAttributes, "customer/profile", "/customer/profile");
        }
        return "redirect:/login";
    }

    @GetMapping("/pharmacist/profile")
    @PreAuthorize("hasRole('PHARMACIST')")
    public String pharmacistProfile(Authentication auth, Model model) {
        return profileView(auth, model, "pharmacist/profile");
    }

    @PostMapping("/pharmacist/profile")
    @PreAuthorize("hasRole('PHARMACIST')")
    public String updatePharmacistProfile(
            @Valid @ModelAttribute("profileUpdateRequest") ProfileUpdateRequest request,
            BindingResult bindingResult,
            Authentication auth,
            Model model,
            RedirectAttributes redirectAttributes) {
        return updateRoleProfile(request, bindingResult, auth, model, redirectAttributes,
                "pharmacist/profile", "/pharmacist/profile");
    }

    @GetMapping("/cashier/profile")
    @PreAuthorize("hasRole('CASHIER')")
    public String cashierProfile(Authentication auth, Model model) {
        return profileView(auth, model, "cashier/profile");
    }

    @PostMapping("/cashier/profile")
    @PreAuthorize("hasRole('CASHIER')")
    public String updateCashierProfile(
            @Valid @ModelAttribute("profileUpdateRequest") ProfileUpdateRequest request,
            BindingResult bindingResult,
            Authentication auth,
            Model model,
            RedirectAttributes redirectAttributes) {
        return updateRoleProfile(request, bindingResult, auth, model, redirectAttributes,
                "cashier/profile", "/cashier/profile");
    }

    @GetMapping("/admin/profile")
    @PreAuthorize("hasRole('ADMIN')")
    public String adminProfile(Authentication auth, Model model) {
        return profileView(auth, model, "admin/profile");
    }

    @PostMapping("/admin/profile")
    @PreAuthorize("hasRole('ADMIN')")
    public String updateAdminProfile(
            @Valid @ModelAttribute("profileUpdateRequest") ProfileUpdateRequest request,
            BindingResult bindingResult,
            Authentication auth,
            Model model,
            RedirectAttributes redirectAttributes) {
        return updateRoleProfile(request, bindingResult, auth, model, redirectAttributes,
                "admin/profile", "/admin/profile");
    }

    private String profileView(Authentication auth, Model model, String view) {
        User user = userService.getUserByUsername(auth.getName());
        model.addAttribute("user", user);
        ProfileUpdateRequest request = new ProfileUpdateRequest();
        request.setFullName(user.getFullName());
        request.setEmail(user.getEmail());
        request.setPhone(user.getPhone());
        model.addAttribute("profileUpdateRequest", request);
        model.addAttribute("myLogs", activityLogService.getLogsForUser(user));
        return view;
    }

    private String updateRoleProfile(ProfileUpdateRequest request, BindingResult bindingResult,
                                     Authentication auth, Model model, RedirectAttributes redirectAttributes,
                                     String view, String redirectPath) {
        if (bindingResult.hasErrors()) {
            User user = userService.getUserByUsername(auth.getName());
            model.addAttribute("user", user);
            model.addAttribute("myLogs", activityLogService.getLogsForUser(user));
            return view;
        }
        try {
            userService.updateProfile(auth.getName(), request);
            redirectAttributes.addFlashAttribute("successMsg", "Profile updated successfully.");
        } catch (ValidationException exception) {
            redirectAttributes.addFlashAttribute("errorMsg", exception.getMessage());
        }
        return "redirect:" + redirectPath;
    }

    // ── Admin: user list & search/filter (US-01 / US-03 / US-09) ─────────

    private static final List<String> ALL_ROLES = List.of("CUSTOMER", "ADMIN", "PHARMACIST", "CASHIER");
    private static final List<String> STAFF_ROLES = List.of("ADMIN", "PHARMACIST", "CASHIER");

    @GetMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    public String listUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            Model model) {
        List<UserAdminDto> users = userService.searchUsers(search, role, status);
        model.addAttribute("users", users);
        model.addAttribute("roles", ALL_ROLES);
        model.addAttribute("staffRoles", STAFF_ROLES);
        model.addAttribute("search", search != null ? search : "");
        model.addAttribute("selectedRole", role != null ? role : "");
        model.addAttribute("selectedStatus", status != null ? status : "");
        model.addAttribute("registerRequest", new RegisterRequest());
        return "users";
    }

    @PostMapping("/admin/users/create")
    @PreAuthorize("hasRole('ADMIN')")
    public String createUser(@Valid @ModelAttribute("registerRequest") RegisterRequest request,
                             BindingResult bindingResult,
                             @RequestParam String roleName,
                             Authentication auth,
                             RedirectAttributes redirectAttributes,
                             Model model) {
        if (bindingResult.hasErrors()) {
            model.addAttribute("users", userService.searchUsers(null, null, null));
            model.addAttribute("roles", ALL_ROLES);
            model.addAttribute("staffRoles", STAFF_ROLES);
            model.addAttribute("selectedRole", roleName);
            model.addAttribute("errorMsg", "Please complete all required user fields correctly.");
            return "users";
        }
        try {
            User admin = userService.getUserByUsername(auth.getName());
            authService.createStaffUser(request, roleName, admin);
            redirectAttributes.addFlashAttribute("successMsg", "Staff user created successfully.");
        } catch (ValidationException e) {
            redirectAttributes.addFlashAttribute("errorMsg", e.getMessage());
        }
        return "redirect:/admin/users";
    }

    // ── Admin: activate user (US-12) ──────────────────────────────────────

    @PostMapping("/admin/users/{id}/activate")
    @PreAuthorize("hasRole('ADMIN')")
    public String activateUser(@PathVariable Long id,
                               Authentication auth,
                               RedirectAttributes redirectAttributes) {
        User admin = userService.getUserByUsername(auth.getName());
        try {
            userService.activateUser(id, admin);
            redirectAttributes.addFlashAttribute("successMsg", "User activated.");
        } catch (ValidationException e) {
            redirectAttributes.addFlashAttribute("errorMsg", e.getMessage());
        }
        return "redirect:/admin/users";
    }

    // ── Admin: deactivate user (US-12) ────────────────────────────────────

    @PostMapping("/admin/users/{id}/deactivate")
    @PreAuthorize("hasRole('ADMIN')")
    public String deactivateUser(@PathVariable Long id,
                                 Authentication auth,
                                 RedirectAttributes redirectAttributes) {
        User admin = userService.getUserByUsername(auth.getName());
        try {
            userService.deactivateUser(id, admin);
            redirectAttributes.addFlashAttribute("successMsg", "User deactivated.");
        } catch (ValidationException e) {
            redirectAttributes.addFlashAttribute("errorMsg", e.getMessage());
        }
        return "redirect:/admin/users";
    }

    // ── Admin: assign role (US-06 / US-11) ───────────────────────────────

    @PostMapping("/admin/users/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public String assignRole(@PathVariable Long id,
                             @RequestParam String roleName,
                             Authentication auth,
                             RedirectAttributes redirectAttributes) {
        User admin = userService.getUserByUsername(auth.getName());
        try {
            userService.assignRole(id, roleName, admin);
            redirectAttributes.addFlashAttribute("successMsg", "Role updated.");
        } catch (ValidationException e) {
            redirectAttributes.addFlashAttribute("errorMsg", e.getMessage());
        }
        return "redirect:/admin/users";
    }

    // ── Admin: reset password (US-05) ─────────────────────────────────────

    @PostMapping("/admin/users/{id}/reset-password")
    @PreAuthorize("hasRole('ADMIN')")
    public String adminResetPassword(@PathVariable Long id,
                                     @RequestParam String newPassword,
                                     Authentication auth,
                                     RedirectAttributes redirectAttributes) {
        User admin = userService.getUserByUsername(auth.getName());
        try {
            authService.adminResetPassword(id, newPassword, admin);
            redirectAttributes.addFlashAttribute("successMsg", "Password reset successfully.");
        } catch (ValidationException e) {
            redirectAttributes.addFlashAttribute("errorMsg", e.getMessage());
        }
        return "redirect:/admin/users";
    }

    // ── Admin: update user info (US-11) ──────────────────────────────────

    @PostMapping("/admin/users/{id}/update")
    @PreAuthorize("hasRole('ADMIN')")
    public String adminUpdateUser(@PathVariable Long id,
                                  @RequestParam String fullName,
                                  @RequestParam String email,
                                  @RequestParam String phone,
                                  Authentication auth,
                                  RedirectAttributes redirectAttributes) {
        User admin = userService.getUserByUsername(auth.getName());
        try {
            userService.adminUpdateUser(id, fullName, email, phone, admin);
            redirectAttributes.addFlashAttribute("successMsg", "User updated.");
        } catch (ValidationException e) {
            redirectAttributes.addFlashAttribute("errorMsg", e.getMessage());
        }
        return "redirect:/admin/users";
    }
}
