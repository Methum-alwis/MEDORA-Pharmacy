package com.pharmacy.management.dto;

import java.time.LocalDate;
import java.util.List;

public record InventoryReportItemDto(
        Long medicineId,
        String medicineName,
        String sku,
        String categoryName,
        int totalPhysicalStock,
        int availableNonExpiredStock,
        int minimumStockThreshold,
        boolean lowStock,
        boolean expired,
        List<BatchItemDto> batches
) {
    public record BatchItemDto(
            Long batchId,
            String batchNumber,
            int quantity,
            LocalDate expiryDate,
            boolean isExpired,
            String supplier
    ) {}
}
