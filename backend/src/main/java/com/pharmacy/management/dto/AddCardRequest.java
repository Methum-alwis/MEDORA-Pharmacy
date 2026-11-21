package com.pharmacy.management.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record AddCardRequest(
        @NotBlank(message = "Cardholder name is required")
        String cardholderName,

        @NotBlank(message = "Card number is required")
        String cardNumber,

        @NotBlank(message = "Expiry month is required")
        @Pattern(regexp = "^(0[1-9]|1[0-2])$", message = "Invalid month format (MM)")
        String expiryMonth,

        @NotBlank(message = "Expiry year is required")
        @Pattern(regexp = "^(20\\d{2}|\\d{2})$", message = "Invalid year format (YYYY)")
        String expiryYear,

        String cvv,

        boolean saveCard,

        boolean setAsDefault
) {}
