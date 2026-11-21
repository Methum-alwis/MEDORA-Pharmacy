package com.pharmacy.management.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record OrderRequest(
        @NotNull Long customerId,
        Long prescriptionId,
        String notes,
        @NotEmpty List<@Valid OrderItemRequest> items) {
}
