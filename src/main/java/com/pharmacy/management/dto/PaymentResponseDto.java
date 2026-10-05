package com.pharmacy.management.dto;

import java.math.BigDecimal;

public record PaymentResponseDto(
        Long paymentId,
        Long orderId,
        Long invoiceId,
        String transactionReference,
        BigDecimal amount,
        String status,
        String paymentMethod,
        String cardBrand,
        String cardLast4,
        String receiptUrl
) {}
