package com.pharmacy.management.security;

import com.pharmacy.management.service.AuthService;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.logout.LogoutHandler;
import org.springframework.security.web.authentication.logout.LogoutSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * After successful login, redirect to the role-appropriate landing page (US-07).
 * Also records logout activity events (US-03, US-14).
 */
@Component
public class CustomAuthenticationSuccessHandler implements AuthenticationSuccessHandler, AuthenticationFailureHandler, LogoutSuccessHandler, LogoutHandler {

    private final AuthService authService;

    public CustomAuthenticationSuccessHandler(@Lazy AuthService authService) {
        this.authService = authService;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request,
                                        HttpServletResponse response,
                                        Authentication authentication)
            throws IOException, ServletException {

        if (authentication != null && authentication.getName() != null && !"anonymousUser".equals(authentication.getName())) {
            authService.recordLogin(authentication.getName(), request);
        }

        String targetUrl = "/dashboard";
        if (authentication != null) {
            boolean isAdmin = authentication.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
            boolean isPharmacist = authentication.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_PHARMACIST"));
            boolean isCashier = authentication.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_CASHIER"));
            boolean isCustomer = authentication.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_CUSTOMER"));

            if (isAdmin) {
                targetUrl = "/admin/dashboard";
            } else if (isPharmacist) {
                targetUrl = "/pharmacist/dashboard";
            } else if (isCashier) {
                targetUrl = "/cashier/dashboard";
            } else if (isCustomer) {
                targetUrl = "/customer/dashboard";
            }
        }

        response.sendRedirect(request.getContextPath() + targetUrl);
    }

    @Override
    public void onAuthenticationFailure(HttpServletRequest request,
                                        HttpServletResponse response,
                                        org.springframework.security.core.AuthenticationException exception)
            throws IOException {
        boolean isDisabled = (exception instanceof org.springframework.security.authentication.DisabledException)
                || (exception != null && exception.getCause() instanceof org.springframework.security.authentication.DisabledException)
                || (exception != null && exception.getMessage() != null && exception.getMessage().toLowerCase().contains("disabled"))
                || (exception != null && exception.getMessage() != null && exception.getMessage().toLowerCase().contains("deactivated"));

        if (isDisabled) {
            response.sendRedirect(request.getContextPath() + "/login?error=disabled");
        } else {
            response.sendRedirect(request.getContextPath() + "/login?error=true");
        }
    }

    @Override
    public void logout(HttpServletRequest request, HttpServletResponse response, Authentication authentication) {
        if (authentication != null && authentication.getName() != null && !"anonymousUser".equals(authentication.getName())) {
            authService.recordLogout(authentication.getName(), request);
        }
    }

    @Override
    public void onLogoutSuccess(HttpServletRequest request, HttpServletResponse response,
                                Authentication authentication) throws IOException {
        response.sendRedirect(request.getContextPath() + "/login?logout=true");
    }
}
