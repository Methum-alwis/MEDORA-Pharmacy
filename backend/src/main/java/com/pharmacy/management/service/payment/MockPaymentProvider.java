package com.pharmacy.management.service.payment;

import com.pharmacy.management.entity.SavedCard;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.util.CardValidationUtil;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Service
public class MockPaymentProvider implements PaymentProvider {

    @Override
    public PaymentResult authorizePayment(BigDecimal amount, String cardholderName, String cardNumber, String expiryMonth, String expiryYear, String cvv) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            return new PaymentResult(false, null, null, null, null, "Invalid payment amount.");
        }

        try {
            CardValidationUtil.validateCardDetails(cardholderName, cardNumber, expiryMonth, expiryYear, cvv);
        } catch (ValidationException e) {
            return new PaymentResult(false, null, null, null, null, e.getMessage());
        }

        String clean = CardValidationUtil.cleanCardNumber(cardNumber);
        SavedCard.Brand brand = CardValidationUtil.detectBrand(clean);
        String last4 = clean.length() >= 4 ? clean.substring(clean.length() - 4) : "0000";
        String txRef = String.format("PAY-%d-%06d", LocalDate.now().getYear(), Math.abs(UUID.randomUUID().getMostSignificantBits() % 1000000L));
        String token = "TOKEN-" + UUID.randomUUID().toString().substring(0, 18).toUpperCase();

        return new PaymentResult(true, txRef, token, brand, last4, "Test Payment Approved");
    }

    @Override
    public PaymentResult authorizeWithToken(BigDecimal amount, String providerToken, String cardholderName, SavedCard.Brand brand, String last4) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            return new PaymentResult(false, null, null, null, null, "Invalid payment amount.");
        }
        if (providerToken == null || providerToken.isBlank()) {
            return new PaymentResult(false, null, null, null, null, "Invalid payment card token.");
        }

        String txRef = String.format("PAY-%d-%06d", LocalDate.now().getYear(), Math.abs(UUID.randomUUID().getMostSignificantBits() % 1000000L));
        return new PaymentResult(true, txRef, providerToken, brand == null ? SavedCard.Brand.GENERIC : brand, last4, "Test Saved Card Payment Approved");
    }
}
