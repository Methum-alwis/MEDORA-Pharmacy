package com.pharmacy.management.dto;

import com.pharmacy.management.entity.Payment;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record SalesRecordDto(
        Long transactionId,
        Long orderId,
        String orderNumber,
        Long invoiceId,
        String invoiceNumber,
        String receiptNumber,
        Long customerId,
        String customerName,
        String customerEmail,
        BigDecimal totalAmount,
        Payment.Method paymentMethod,
        String paymentStatus,
        String transactionReference,
        String maskedCard,
        String cashierName,
        String medicinesSummary,
        LocalDateTime date
) {
}
