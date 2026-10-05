package com.pharmacy.management.dto;

import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Read-only DTO used in the admin users table (US-10/11/12).
 */
@Data
public class UserAdminDto {

    private Long id;
    private String username;
    private String fullName;
    private String email;
    private String phone;
    private boolean active;
    private String roleName;
    private LocalDateTime createdAt;
    private LocalDateTime lastLogin;

    public static UserAdminDto from(User user) {
        UserAdminDto dto = new UserAdminDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setFullName(user.getFullName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setActive(user.isActive());
        dto.setRoleName(user.getRole() != null ? user.getRole().getName().name() : "");
        dto.setCreatedAt(user.getCreatedAt());
        dto.setLastLogin(user.getLastLogin());
        return dto;
    }
}
