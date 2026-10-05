package com.pharmacy.management.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record OrderItemRequest(@NotNull Long medicineId, @NotNull @Positive Integer quantity) {
}
