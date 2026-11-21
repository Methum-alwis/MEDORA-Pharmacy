package com.pharmacy.management.dto;

import com.pharmacy.management.entity.SavedCard;

public record SavedCardResponse(
        Long id,
        String cardholderName,
        String cardBrand,
        String last4,
        String maskedNumber,
        String expiryMonth,
        String expiryYear,
        boolean isDefault
) {
    public static SavedCardResponse from(SavedCard card) {
        return new SavedCardResponse(
                card.getId(),
                card.getCardholderName(),
                card.getCardBrand().name(),
                card.getLast4(),
                "**** **** **** " + card.getLast4(),
                card.getExpiryMonth(),
                card.getExpiryYear(),
                card.isDefault()
        );
    }
}
