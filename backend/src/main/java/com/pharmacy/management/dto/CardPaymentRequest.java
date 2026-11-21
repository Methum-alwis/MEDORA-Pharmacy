package com.pharmacy.management.dto;

import jakarta.validation.constraints.NotNull;

public record CardPaymentRequest(
        @NotNull(message = "Order ID is required")
        Long orderId,

        Long savedCardId,

        String cardholderName,
        String cardNumber,
        String expiryMonth,
        String expiryYear,
        String cvv,

        boolean saveCard
) {}
