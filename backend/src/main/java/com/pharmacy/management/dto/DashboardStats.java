package com.pharmacy.management.dto;

import java.math.BigDecimal;

public record DashboardStats(
        BigDecimal todaySales,
        BigDecimal todayRevenue,
        long lowStockCount,
        long pendingOrders,
        long unpaidInvoices) {
}
