package com.pharmacy.management.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * DTO for profile update form (US-09).
 */
@Data
public class ProfileUpdateRequest {

    @NotBlank(message = "Full name is required")
    @Size(max = 100)
    private String fullName;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email address")
    private String email;

    @Size(max = 20)
    private String phone;

    /** Current password — required only when changing password */
    private String currentPassword;

    /** New password — optional; leave blank to keep current */
    @Size(min = 6, message = "New password must be at least 6 characters")
    private String newPassword;

    private String confirmNewPassword;
}
