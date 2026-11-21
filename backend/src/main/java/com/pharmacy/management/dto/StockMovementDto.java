package com.pharmacy.management.dto;

import com.pharmacy.management.entity.InventoryTransaction;

import java.time.LocalDateTime;

public record StockMovementDto(
        Long transactionId,
        Long medicineId,
        String medicineName,
        InventoryTransaction.Type type,
        int quantity,
        int previousStock,
        int newStock,
        String reference,
        String performedBy,
        LocalDateTime date
) {
}
