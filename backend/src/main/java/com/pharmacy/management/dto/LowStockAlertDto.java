package com.pharmacy.management.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Data Transfer Object for US20 Low-Stock Alerts.
 * Represents medicines whose non-expired available stock is at or below the reorder threshold.
 */
public record LowStockAlertDto(
        Long id,
        String name,
        String sku,
        Integer availableQuantity,
        Integer totalQuantity,
        Integer minimumStock,
        Integer expiredQuantity,
        String status,
        String categoryName,
        BigDecimal unitPrice,
        LocalDate earliestValidExpiryDate
) {
    public String getMedicineName() {
        return name;
    }

    public Integer getAvailableQuantity() {
        return availableQuantity;
    }

    public Integer getThreshold() {
        return minimumStock;
    }

    public String getLowStockStatus() {
        return status;
    }

    public boolean isOutOfStock() {
        return availableQuantity != null && availableQuantity <= 0;
    }
}
