package com.pharmacy.management.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * User entity — core authentication and profile data.
 * US-01 (registration), US-02 (login), US-04 (password encryption),
 * US-06 (role assignment), US-08/09 (profile), US-12 (activate/deactivate).
 */
@Entity
@Table(name = "users",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = "username"),
                @UniqueConstraint(columnNames = "email")
        })
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String username;

    @Column(nullable = false, length = 100)
    private String email;

    /**
     * BCrypt-hashed password (US-04).
     */
    @Column(nullable = false)
    private String password;

    @Column(name = "full_name", length = 100)
    private String fullName;

    @Column(length = 20)
    private String phone;

    /**
     * Account enabled/disabled flag (US-12).
     */
    @Builder.Default
    @Column(nullable = false)
    private boolean active = true;

    /**
     * Role assignment (US-06).
     */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "role_id", nullable = false)
    private Role role;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    /**
     * Tracks last successful login (US-14 — activity logging).
     */
    @Column(name = "last_login")
    private LocalDateTime lastLogin;

    /**
     * Password-reset token (US-05).
     */
    @Column(name = "reset_token", length = 64)
    private String resetToken;

    @Column(name = "reset_token_expiry")
    private LocalDateTime resetTokenExpiry;
}
