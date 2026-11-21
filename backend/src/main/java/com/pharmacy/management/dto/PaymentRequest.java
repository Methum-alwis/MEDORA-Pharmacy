package com.pharmacy.management.dto;

import com.pharmacy.management.entity.Payment;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record PaymentRequest(
        @NotNull @DecimalMin("0.01") BigDecimal amount,
        @NotNull Payment.Method method,
        String reference) {
}
