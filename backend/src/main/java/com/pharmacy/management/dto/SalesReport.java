package com.pharmacy.management.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record SalesReport(
        LocalDate from,
        LocalDate to,
        BigDecimal invoiced,
        BigDecimal collected,
        long invoiceCount,
        BigDecimal previousCollected,
        BigDecimal changePercent,
        long ordersCount,
        BigDecimal cashTotal,
        long cashCount,
        BigDecimal cardTotal,
        long cardCount) {

    public SalesReport(LocalDate from, LocalDate to, BigDecimal invoiced, BigDecimal collected,
                       long invoiceCount, BigDecimal previousCollected, BigDecimal changePercent) {
        this(from, to, invoiced, collected, invoiceCount, previousCollected, changePercent,
                invoiceCount, BigDecimal.ZERO, 0, BigDecimal.ZERO, 0);
    }
}
