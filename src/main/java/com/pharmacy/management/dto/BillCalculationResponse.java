package com.pharmacy.management.dto;

import java.math.BigDecimal;
import java.util.List;

public record BillCalculationResponse(
        List<BillItemBreakdown> items,
        BigDecimal subtotal,
        BigDecimal discount,
        String discountType,
        BigDecimal discountPercent,
        BigDecimal taxableAmount,
        BigDecimal taxRate,
        BigDecimal tax,
        BigDecimal total,
        BigDecimal amountPaid,
        BigDecimal changeDue,
        BigDecimal balanceDue,
        boolean valid,
        List<String> warnings
) {}
