package com.pharmacy.management.service.payment;

import com.pharmacy.management.entity.SavedCard;

import java.math.BigDecimal;

public interface PaymentProvider {

    PaymentResult authorizePayment(BigDecimal amount, String cardholderName, String cardNumber, String expiryMonth, String expiryYear, String cvv);

    PaymentResult authorizeWithToken(BigDecimal amount, String providerToken, String cardholderName, SavedCard.Brand brand, String last4);

    record PaymentResult(
            boolean success,
            String transactionReference,
            String providerToken,
            SavedCard.Brand cardBrand,
            String cardLast4,
            String message
    ) {}
}
