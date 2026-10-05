package com.pharmacy.management.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CartItemRequest(@NotNull Long medicineId, @NotNull @Min(1) Integer quantity) { }