package com.pharmacy.management.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.math.BigDecimal;
import java.util.List;

public record CalculateBillRequest(
        @NotEmpty(message = "At least one medication item must be provided for calculation.")
        List<@Valid CreateBillItemRequest> items,

        BigDecimal discount,
        String discountType, // "AMOUNT" or "PERCENTAGE" (defaults to "AMOUNT")
        BigDecimal taxRate,
        BigDecimal amountPaid
) {}
