package com.pharmacy.management.config;

import com.pharmacy.management.security.CustomAuthenticationSuccessHandler;
import com.pharmacy.management.service.CustomUserDetailsService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.util.matcher.AntPathRequestMatcher;
import org.springframework.security.config.annotation.web.configuration.WebSecurityCustomizer;
import jakarta.servlet.DispatcherType;
import org.springframework.http.MediaType;
import org.springframework.http.HttpMethod;
import java.nio.charset.StandardCharsets;

/**
 * Full session-based Spring Security configuration for the Pharmacy System.
 * US-02 login · US-03 logout · US-07 role-based access · US-13 session · US-15 remember-me
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final CustomUserDetailsService userDetailsService;
    private final CustomAuthenticationSuccessHandler successHandler;
    private final PasswordEncoder passwordEncoder;

    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config)
            throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public WebSecurityCustomizer webSecurityCustomizer() {
        return (web) -> web.ignoring().requestMatchers(
            AntPathRequestMatcher.antMatcher("/frontend-assets/**"),
            AntPathRequestMatcher.antMatcher("/favicon.ico")
        );
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .authenticationProvider(authenticationProvider())
            .csrf(csrf -> csrf.ignoringRequestMatchers("/api/**", "/customer/payment/process-cash"))
            .exceptionHandling(exceptions -> exceptions
                .defaultAuthenticationEntryPointFor((request, response, authException) -> {
                    response.setStatus(401);
                    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                    response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                    response.getWriter().write("{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"Authentication is required.\"}");
                }, new AntPathRequestMatcher("/api/**"))
                .defaultAccessDeniedHandlerFor((request, response, accessDeniedException) -> {
                    response.setStatus(403);
                    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                    response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                    response.getWriter().write("{\"status\":403,\"error\":\"Forbidden\",\"message\":\"You do not have permission to access this resource.\"}");
                }, new AntPathRequestMatcher("/api/**")))

            .headers(headers -> headers
                .referrerPolicy(referrer -> referrer.policy(
                    org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.ORIGIN_WHEN_CROSS_ORIGIN
                ))
            )
            // ── URL-based role access (US-07) ─────────────────────────
            .authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(DispatcherType.FORWARD, DispatcherType.ERROR).permitAll()
                // Public: login, register, static assets
                .requestMatchers(
                    AntPathRequestMatcher.antMatcher("/"),
                    AntPathRequestMatcher.antMatcher("/index.html"),
                    AntPathRequestMatcher.antMatcher("/frontend-assets/**"),
                    AntPathRequestMatcher.antMatcher("/css/**"),
                    AntPathRequestMatcher.antMatcher("/js/**"),
                    AntPathRequestMatcher.antMatcher("/images/**"),
                    AntPathRequestMatcher.antMatcher("/favicon.ico"),
                    AntPathRequestMatcher.antMatcher("/epics"),
                    AntPathRequestMatcher.antMatcher("/login"),
                    AntPathRequestMatcher.antMatcher("/register"),
                    AntPathRequestMatcher.antMatcher("/customer/login"),
                    AntPathRequestMatcher.antMatcher("/customer/register"),
                    AntPathRequestMatcher.antMatcher("/staff/login"),
                    AntPathRequestMatcher.antMatcher("/pharmacist/login"),
                    AntPathRequestMatcher.antMatcher("/cashier/login"),
                    AntPathRequestMatcher.antMatcher("/customer/forgot-password"),
                    AntPathRequestMatcher.antMatcher("/customer/reset-password"),
                    AntPathRequestMatcher.antMatcher("/forgot-password"),
                    AntPathRequestMatcher.antMatcher("/reset-password"),
                    AntPathRequestMatcher.antMatcher("/shop"),
                    AntPathRequestMatcher.antMatcher("/shop/**"),
                    AntPathRequestMatcher.antMatcher("/medicine/**"),
                    AntPathRequestMatcher.antMatcher("/blog"),
                    AntPathRequestMatcher.antMatcher("/contact"),
                    AntPathRequestMatcher.antMatcher("/api/health"),
                    AntPathRequestMatcher.antMatcher("/api/payment/**"),
                    AntPathRequestMatcher.antMatcher("/api/payments/**"),
                    AntPathRequestMatcher.antMatcher("/error")
                ).permitAll()

                .requestMatchers(HttpMethod.GET, "/api/inventory", "/api/inventory/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/payment/payhere/notify", "/api/payments/payhere/notify", "/api/payment/**", "/api/payments/**").permitAll()

                .requestMatchers("/customer/**").hasRole("CUSTOMER")
                .requestMatchers("/cashier/**").hasRole("CASHIER")

                // Pharmacist module: keep its API and pages behind the pharmacist role.
                .requestMatchers("/pharmacist/**", "/api/pharmacist/**").hasRole("PHARMACIST")

                // Admin-only areas
                .requestMatchers("/admin/**", "/users/**", "/api/admin/**", "/reports", "/reports/**").hasRole("ADMIN")

                // Staff shared areas
                .requestMatchers("/medicines", "/medicines/**", "/inventory", "/inventory/**").hasAnyRole("PHARMACIST", "ADMIN")
                .requestMatchers("/billing", "/billing/**", "/sales", "/sales/**").hasAnyRole("CASHIER", "ADMIN")
                .requestMatchers("/orders", "/orders/**").hasAnyRole("ADMIN", "PHARMACIST", "CASHIER")

                // Prescription API — role-level access controlled by @PreAuthorize on each endpoint
                .requestMatchers("/api/prescriptions/**").authenticated()

                // All authenticated users
                .anyRequest().authenticated()
            )

            // ── Form login (US-02) ─────────────────────────────────────
            .formLogin(form -> form
                .loginPage("/login")
                .loginProcessingUrl("/login")
                .usernameParameter("username")
                .passwordParameter("password")
                .successHandler(successHandler)
                .failureHandler(successHandler)
                .permitAll()
            )

            // ── Logout (US-03) ─────────────────────────────────────────
            .logout(logout -> logout
                .logoutRequestMatcher(new AntPathRequestMatcher("/logout"))
                .addLogoutHandler(successHandler)
                .logoutSuccessHandler(successHandler)
                .invalidateHttpSession(true)
                .deleteCookies("JSESSIONID", "remember-me")
                .clearAuthentication(true)
                .permitAll()
            )

            // ── Remember-me (US-15) ────────────────────────────────────
            .rememberMe(rem -> rem
                .key("pharmacyRememberMeKey2024")
                .tokenValiditySeconds(7 * 24 * 60 * 60)  // 7 days
                .userDetailsService(userDetailsService)
                .rememberMeParameter("remember-me")
            )

            // ── Session management (US-13) ─────────────────────────────
            .sessionManagement(session -> session
                .maximumSessions(1)
                .maxSessionsPreventsLogin(false)
            );

        return http.build();
    }
}
