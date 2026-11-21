package com.pharmacy.management.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record RestockRequest(
        @NotBlank(message = "Batch number is required")
        String batchNumber,

        @NotNull(message = "Quantity is required")
        @Min(value = 1, message = "Quantity must be at least 1")
        Integer quantity,

        @NotNull(message = "Expiry date is required")
        LocalDate expiryDate,

        String supplier,
        String notes
) {
}
