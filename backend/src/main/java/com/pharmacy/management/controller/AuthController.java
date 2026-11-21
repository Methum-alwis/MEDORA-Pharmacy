package com.pharmacy.management.controller;

import com.pharmacy.management.dto.RegisterRequest;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.service.AuthService;
import com.pharmacy.management.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

/**
 * AuthController — handles login page rendering, registration (US-01/02/03/05).
 * Spring Security handles the actual credential check at POST /login.
 */
@Controller
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    // ── Login (US-02) ─────────────────────────────────────────────────────

    @GetMapping("/login")
    public String loginPage(@RequestParam(required = false) String error,
                            @RequestParam(required = false) String logout,
                            Model model,
                            Authentication auth) {
        // Already logged in → redirect to dashboard
        if (auth != null && auth.isAuthenticated() && !(auth instanceof AnonymousAuthenticationToken) && !"anonymousUser".equals(auth.getName())) {
            if (auth.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals("ROLE_PHARMACIST"))) {
                return "redirect:/pharmacist/dashboard";
            }
            if (auth.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals("ROLE_CASHIER"))) {
                return "redirect:/cashier/dashboard";
            }
            if (auth.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"))) {
                return "redirect:/admin/dashboard";
            }
            if (auth.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals("ROLE_CUSTOMER"))) {
                return "redirect:/customer/dashboard";
            }
            return "redirect:/dashboard";
        }
        if ("disabled".equalsIgnoreCase(error)) {
            model.addAttribute("errorMsg", "This account has been deactivated. Please contact an administrator.");
        } else if (error != null) {
            model.addAttribute("errorMsg", "Invalid username/email or password.");
        }
        if (logout != null) {
            model.addAttribute("successMsg", "You have been logged out successfully.");
        }
        return "login";
    }

    @GetMapping("/staff/login")
    public String staffLoginPage(@RequestParam(required = false) String error,
                                 @RequestParam(required = false) String logout,
                                 Model model,
                                 Authentication auth) {
        return "redirect:/login";
    }

    @GetMapping("/customer/login")
    public String customerLoginPage(@RequestParam(required = false) String error,
                                    @RequestParam(required = false) String logout,
                                    Model model,
                                    Authentication auth) {
        return "redirect:/login";
    }

    @GetMapping("/pharmacist/login")
    public String pharmacistLoginPage(@RequestParam(required = false) String error,
                                      Model model,
                                      Authentication auth) {
        return "redirect:/login";
    }

    /**
     * Records login timestamp & activity log after Spring Security authenticates.
     * Wired as a success redirect from the custom success handler.
     */
    @GetMapping("/login-success")
    public String loginSuccess(HttpServletRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null) {
            authService.recordLogin(auth.getName(), request);
            if (auth.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals("ROLE_CUSTOMER"))) {
                return "redirect:/customer/dashboard";
            }
            if (auth.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals("ROLE_PHARMACIST"))) {
                return "redirect:/pharmacist/dashboard";
            }
            if (auth.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals("ROLE_CASHIER"))) {
                return "redirect:/cashier/dashboard";
            }
            if (auth.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"))) {
                return "redirect:/admin/dashboard";
            }
            if (auth.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals("ROLE_CASHIER"))) {
                return "redirect:/cashier/dashboard";
            }
        }
        return "redirect:/dashboard";
    }

    // ── Root & React SPA routes ──────────────────────────────────────────────

    @GetMapping({"/", "/epics", "/shop", "/medicine/{id}", "/blog", "/contact"})
    public String root() {
        return "forward:/index.html";
    }

    // ── Registration (US-01) ──────────────────────────────────────────────

    @GetMapping("/register")
    public String registerPage(Model model) {
        model.addAttribute("registerRequest", new RegisterRequest());
        return "register";
    }

    @GetMapping("/customer/register")
    public String customerRegisterPage(Model model) {
        return "redirect:/register";
    }

    @PostMapping({"/register", "/customer/register"})
    public String customerRegister(@Valid @ModelAttribute("registerRequest") RegisterRequest request,
                                   BindingResult bindingResult,
                                   RedirectAttributes redirectAttributes,
                                   Model model) {
        request.setRoleName(null);
        if (bindingResult.hasErrors()) {
            String firstError = bindingResult.getAllErrors().stream()
                    .map(org.springframework.context.support.DefaultMessageSourceResolvable::getDefaultMessage)
                    .filter(java.util.Objects::nonNull)
                    .findFirst()
                    .orElse("Please complete all required fields correctly.");
            model.addAttribute("errorMsg", firstError);
            return "register";
        }
        try {
            authService.register(request);
            redirectAttributes.addFlashAttribute("successMsg", "Account created successfully. Please log in.");
            return "redirect:/login";
        } catch (ValidationException exception) {
            model.addAttribute("errorMsg", exception.getMessage());
            return "register";
        }
    }

    // ── Password Reset (US-05) ────────────────────────────────────────────

    @GetMapping("/forgot-password")
    public String forgotPasswordPage() {
        return "forgot-password";
    }

    @PostMapping("/forgot-password")
    public String forgotPassword(@RequestParam String email,
                                 RedirectAttributes redirectAttributes) {
        try {
            String token = authService.generateResetToken(email);
            // In production: send email. For now, show token on screen.
            redirectAttributes.addFlashAttribute("infoMsg",
                    "Reset link generated. Token: " + token
                            + " — Use /reset-password?token=" + token);
        } catch (ValidationException e) {
            redirectAttributes.addFlashAttribute("errorMsg", e.getMessage());
        }
        return "redirect:/forgot-password";
    }

    @GetMapping("/reset-password")
    public String resetPasswordPage(@RequestParam String token, Model model) {
        model.addAttribute("token", token);
        return "reset-password";
    }

    @PostMapping("/reset-password")
    public String resetPassword(@RequestParam String token,
                                @RequestParam String newPassword,
                                @RequestParam String confirmPassword,
                                RedirectAttributes redirectAttributes) {
        try {
            authService.resetPassword(token, newPassword, confirmPassword);
            redirectAttributes.addFlashAttribute("successMsg",
                    "Password reset successfully. Please log in.");
            return "redirect:/login";
        } catch (ValidationException e) {
            redirectAttributes.addFlashAttribute("errorMsg", e.getMessage());
            return "redirect:/reset-password?token=" + token;
        }
    }
}
