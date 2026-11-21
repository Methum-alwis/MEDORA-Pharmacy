package com.pharmacy.management.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * ActivityLog entity — records login/logout and admin actions (US-14).
 */
@Entity
@Table(name = "activity_logs")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActivityLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * The user who performed the action. Nullable for failed login attempts or cleared references.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "recorded_user_id")
    private Long recordedUserId;

    @Column(name = "username", length = 50)
    private String username;

    @Column(name = "full_name", length = 100)
    private String fullName;

    @Column(name = "email", length = 100)
    private String email;

    @Column(name = "role", length = 50)
    private String role;

    @Column(nullable = false, length = 50)
    private String action;

    @Column(length = 255)
    private String description;

    @Column(name = "ip_address", length = 45)
    private String ipAddress;

    @CreationTimestamp
    @Column(name = "timestamp", updatable = false)
    private LocalDateTime timestamp;

    public Long getUserId() {
        if (recordedUserId != null) {
            return recordedUserId;
        }
        return user != null ? user.getId() : null;
    }

    public String getDisplayUsername() {
        if (username != null && !username.isBlank()) {
            return username;
        }
        return user != null ? user.getUsername() : "SYSTEM";
    }

    public String getDisplayFullName() {
        if (fullName != null && !fullName.isBlank()) {
            return fullName;
        }
        return user != null ? user.getFullName() : "-";
    }

    public String getDisplayEmail() {
        if (email != null && !email.isBlank()) {
            return email;
        }
        return user != null ? user.getEmail() : "-";
    }

    public String getDisplayRole() {
        if (role != null && !role.isBlank()) {
            return role;
        }
        if (user != null && user.getRole() != null && user.getRole().getName() != null) {
            return user.getRole().getName().name();
        }
        return "-";
    }
}
