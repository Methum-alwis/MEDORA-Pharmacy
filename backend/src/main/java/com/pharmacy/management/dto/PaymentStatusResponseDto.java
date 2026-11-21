package com.pharmacy.management.dto;

import java.math.BigDecimal;

public record PaymentStatusResponseDto(
        Long orderId,
        String orderReference,
        String orderStatus,
        String paymentStatus,
        String paymentMethod,
        String transactionReference,
        BigDecimal amount,
        boolean isPaid,
        String message
) {
}
