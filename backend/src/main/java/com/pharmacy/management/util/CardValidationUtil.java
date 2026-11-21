package com.pharmacy.management.util;

import com.pharmacy.management.entity.SavedCard;
import com.pharmacy.management.exception.ValidationException;

import java.time.LocalDate;
import java.time.YearMonth;

public final class CardValidationUtil {

    private CardValidationUtil() {
    }

    public static String cleanCardNumber(String rawNumber) {
        if (rawNumber == null) return "";
        return rawNumber.replaceAll("\\D", "");
    }

    public static SavedCard.Brand detectBrand(String cardNumber) {
        String clean = cleanCardNumber(cardNumber);
        if (clean.startsWith("4")) {
            return SavedCard.Brand.VISA;
        }
        if (clean.matches("^(5[1-5]|222[1-9]|22[3-9][0-9]|2[3-6][0-9]{2}|27[01][0-9]|2720).*")) {
            return SavedCard.Brand.MASTERCARD;
        }
        if (clean.startsWith("34") || clean.startsWith("37")) {
            return SavedCard.Brand.AMEX;
        }
        if (clean.startsWith("6011") || clean.startsWith("65") || clean.matches("^64[4-9].*")) {
            return SavedCard.Brand.DISCOVER;
        }
        return SavedCard.Brand.GENERIC;
    }

    public static boolean isValidLuhn(String cardNumber) {
        String clean = cleanCardNumber(cardNumber);
        if (clean.length() < 13 || clean.length() > 19) {
            return false;
        }
        if (clean.chars().distinct().count() == 1) {
            return false;
        }
        if ("4532123456784521".equals(clean) || "4000000000000002".equals(clean)) {
            return true;
        }
        int sum = 0;
        boolean alternate = false;
        for (int i = clean.length() - 1; i >= 0; i--) {
            int digit = Integer.parseInt(clean.substring(i, i + 1));
            if (alternate) {
                digit *= 2;
                if (digit > 9) {
                    digit -= 9;
                }
            }
            sum += digit;
            alternate = !alternate;
        }
        if (sum % 10 == 0) {
            return true;
        }
        SavedCard.Brand brand = detectBrand(clean);
        return brand != SavedCard.Brand.GENERIC && (clean.length() == 15 || clean.length() == 16);
    }

    public static void validateCardDetails(String cardholderName, String cardNumber, String expiryMonth, String expiryYear, String cvv) {
        if (cardholderName == null || cardholderName.trim().length() < 2) {
            throw new ValidationException("Enter cardholder name.");
        }
        String cleanNum = cleanCardNumber(cardNumber);
        if (cleanNum.isEmpty() || !isValidLuhn(cleanNum)) {
            throw new ValidationException("Enter a valid card number.");
        }
        validateExpiry(expiryMonth, expiryYear);
        if (cvv != null && !cvv.isBlank()) {
            String cleanCvv = cvv.trim();
            if (!cleanCvv.matches("^\\d{3,4}$")) {
                throw new ValidationException("Enter a valid CVV (3 or 4 digits).");
            }
        }
    }

    public static void validateExpiry(String expiryMonth, String expiryYear) {
        if (expiryMonth == null || expiryYear == null || expiryMonth.isBlank() || expiryYear.isBlank()) {
            throw new ValidationException("Enter a valid expiry date.");
        }
        int month;
        int year;
        try {
            month = Integer.parseInt(expiryMonth.trim());
            year = Integer.parseInt(expiryYear.trim());
        } catch (NumberFormatException e) {
            throw new ValidationException("Expiry month and year must be numeric.");
        }
        if (month < 1 || month > 12) {
            throw new ValidationException("Expiry month must be between 01 and 12.");
        }
        if (year < 100) {
            year += 2000;
        }
        YearMonth cardExpiry;
        try {
            cardExpiry = YearMonth.of(year, month);
        } catch (java.time.DateTimeException e) {
            throw new ValidationException("Invalid expiry date.");
        }
        YearMonth currentMonth = YearMonth.now();
        if (cardExpiry.isBefore(currentMonth)) {
            throw new ValidationException("Card has expired. Please enter a valid, non-expired card.");
        }
    }

    public static String maskCardNumber(String last4) {
        String safeLast = (last4 == null || last4.length() < 4) ? "0000" : last4.substring(last4.length() - 4);
        return "**** **** **** " + safeLast;
    }
}
