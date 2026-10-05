package com.pharmacy.management.dto;

import java.math.BigDecimal;

public record PayHerePaymentParamsDto(
        boolean sandbox,
        String checkoutUrl,
        String merchantId,
        String orderId,
        String items,
        String currency,
        BigDecimal amount,
        String formattedAmount,
        String hash,
        String returnUrl,
        String cancelUrl,
        String notifyUrl,
        String firstName,
        String lastName,
        String email,
        String phone,
        String address,
        String city,
        String country
) {
}
