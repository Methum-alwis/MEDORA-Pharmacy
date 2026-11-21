package com.pharmacy.management.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record MobilePaymentRequest(
        @NotNull(message = "Order ID is required")
        Long orderId,

        @NotBlank(message = "Mobile provider is required")
        String mobileProvider,

        @NotBlank(message = "Mobile phone number is required")
        String mobileNumber,

        @NotBlank(message = "Transaction reference or ID is required")
        String transactionReference
) {}
