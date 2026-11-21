package com.pharmacy.management.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TransferPaymentRequest(
        @NotNull(message = "Order ID is required")
        Long orderId,

        @NotBlank(message = "Bank name is required")
        String bankName,

        @NotBlank(message = "Sender account or account holder name is required")
        String senderAccount,

        @NotBlank(message = "Transaction reference or receipt number is required")
        String transactionReference,

        String notes
) {}
