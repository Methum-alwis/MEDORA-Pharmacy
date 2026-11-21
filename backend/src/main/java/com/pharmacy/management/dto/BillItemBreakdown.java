package com.pharmacy.management.dto;

import java.math.BigDecimal;

public record BillItemBreakdown(
        Long medicineId,
        String medicineName,
        String sku,
        BigDecimal unitPrice,
        Integer quantity,
        BigDecimal lineTotal,
        Integer availableStock,
        boolean active,
        boolean expired
) {}
