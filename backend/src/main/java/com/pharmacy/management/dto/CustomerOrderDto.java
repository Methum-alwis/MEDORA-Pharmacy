package com.pharmacy.management.dto;

import com.pharmacy.management.entity.Invoice;
import com.pharmacy.management.entity.Order;
import com.pharmacy.management.entity.Payment;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record CustomerOrderDto(
        Long id,
        LocalDateTime createdAt,
        String status,
        List<Item> items,
        BigDecimal total,
        boolean cancellable,
        String orderType,
        Long prescriptionId,
        String paymentMethod,
        String paymentStatus,
        boolean hasReceipt
) {
    public static CustomerOrderDto from(Order order) {
        return from(order, null);
    }

    public static CustomerOrderDto from(Order order, Invoice invoice) {
        List<Item> items = order.getItems().stream()
                .map(item -> new Item(item.getMedicine().getName(), item.getQuantity(), item.getMedicine().getUnitPrice()))
                .toList();
        BigDecimal total = invoice != null && invoice.getTotal() != null
                ? invoice.getTotal()
                : items.stream()
                        .map(item -> item.unitPrice().multiply(BigDecimal.valueOf(item.quantity())))
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
        boolean cancellable = order.getStatus() == Order.Status.PENDING
                || order.getStatus() == Order.Status.CONFIRMED
                || order.getStatus() == Order.Status.READY;
        String orderType = order.getPrescription() != null ? "PRESCRIPTION" : "NORMAL";
        Long prescriptionId = order.getPrescription() != null ? order.getPrescription().getId() : null;
        String paymentMethod = null;
        String paymentStatus = invoice != null ? invoice.getStatus().name() : "UNPAID";
        boolean hasPayments = invoice != null && invoice.getPayments() != null && !invoice.getPayments().isEmpty();
        boolean hasReceipt = invoice != null && (invoice.getStatus() == Invoice.Status.PAID || hasPayments);
        if (hasPayments) {
            Payment p = invoice.getPayments().get(invoice.getPayments().size() - 1);
            if (p != null && p.getMethod() != null) {
                paymentMethod = p.getMethod().name();
            }
        }
        return new CustomerOrderDto(
                order.getId(),
                order.getCreatedAt(),
                order.getStatus().name(),
                items,
                total,
                cancellable,
                orderType,
                prescriptionId,
                paymentMethod,
                paymentStatus,
                hasReceipt
        );
    }

    public record Item(String medicine, Integer quantity, BigDecimal unitPrice) { }
}