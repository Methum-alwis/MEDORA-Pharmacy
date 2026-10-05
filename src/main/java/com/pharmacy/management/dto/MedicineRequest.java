package com.pharmacy.management.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MedicineRequest(
        @NotBlank String name,
        @NotBlank String sku,
        @NotNull @PositiveOrZero Integer stockQuantity,
        @NotNull @PositiveOrZero Integer minimumStock,
                @NotNull @Positive BigDecimal unitPrice,
                Long categoryId,
                String description,
                LocalDate expiryDate,
                boolean prescriptionRequired,
                Boolean active,
                String imageUrl) {

    public MedicineRequest(String name, String sku, Integer stockQuantity, Integer minimumStock,
                                                   BigDecimal unitPrice) {
                this(name, sku, stockQuantity, minimumStock, unitPrice, null, null, null, false, true, null);
        }
}
