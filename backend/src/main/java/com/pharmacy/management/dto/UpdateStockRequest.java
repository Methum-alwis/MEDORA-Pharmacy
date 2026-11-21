package com.pharmacy.management.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record UpdateStockRequest(
        Long batchId,

        @NotNull(message = "Quantity is required")
        @Min(value = 0, message = "Stock quantity cannot be negative")
        Integer quantity,

        String reason
) {
}
