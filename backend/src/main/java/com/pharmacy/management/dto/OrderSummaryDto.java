package com.pharmacy.management.dto;

import com.pharmacy.management.entity.Invoice;
import com.pharmacy.management.entity.Order;
import com.pharmacy.management.entity.OrderItem;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Flat DTO for the Admin/Cashier Orders table.
 * Contains both prescription and normal order data in a single structure.
 */
public record OrderSummaryDto(
        Long id,
        String orderNumber,
        String orderType,
        String customerName,
        String customerUsername,
        String customerEmail,
        String customerPhone,
        List<ItemDto> items,
        BigDecimal total,
        String orderStatus,
        String paymentStatus,
        BigDecimal amountPaid,
        String invoiceNumber,
        Long invoiceId,
        Long prescriptionId,
        String prescriptionStatus,
        String prescriptionImagePath,
        String prescriptionFileName,
        String prescriptionFileType,
        String doctorName,
        LocalDateTime createdAt,
        LocalDateTime dispensedAt,
        String notes
) {
    public record ItemDto(
            Long id,
            Long medicineId,
            String medicineName,
            String medicineSku,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal subtotal
    ) {
        public static ItemDto from(OrderItem item) {
            BigDecimal price = item.getMedicine() != null ? item.getMedicine().getUnitPrice() : BigDecimal.ZERO;
            BigDecimal sub = price.multiply(BigDecimal.valueOf(item.getQuantity()));
            return new ItemDto(
                    item.getId(),
                    item.getMedicine() != null ? item.getMedicine().getId() : null,
                    item.getMedicine() != null ? item.getMedicine().getName() : "Unknown",
                    item.getMedicine() != null ? item.getMedicine().getSku() : null,
                    item.getQuantity(),
                    price,
                    sub
            );
        }
    }

    public static OrderSummaryDto from(Order order, Invoice invoice) {
        List<ItemDto> items = order.getItems() == null ? List.of()
                : order.getItems().stream().map(ItemDto::from).toList();

        BigDecimal total = items.stream()
                .map(ItemDto::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (invoice != null && invoice.getTotal() != null) {
            total = invoice.getTotal();
        }

        String paymentStatus = null;
        BigDecimal amountPaid = BigDecimal.ZERO;
        String invoiceNumber = null;
        Long invoiceId = null;
        if (invoice != null) {
            paymentStatus = invoice.getStatus() != null ? invoice.getStatus().name() : null;
            amountPaid = invoice.getAmountPaid() != null ? invoice.getAmountPaid() : BigDecimal.ZERO;
            invoiceNumber = invoice.getInvoiceNumber();
            invoiceId = invoice.getId();
        }

        boolean isPrescriptionOrder = order.getPrescription() != null;
        String orderType = isPrescriptionOrder ? "PRESCRIPTION" : "NORMAL";

        Long prescriptionId = null;
        String prescriptionStatus = null;
        String prescriptionImagePath = null;
        String prescriptionFileName = null;
        String prescriptionFileType = null;
        String doctorName = null;

        if (isPrescriptionOrder) {
            var rx = order.getPrescription();
            prescriptionId = rx.getId();
            prescriptionStatus = rx.getStatus() != null ? rx.getStatus().name() : null;
            prescriptionImagePath = rx.getFilePath();
            prescriptionFileName = rx.getFileName();
            prescriptionFileType = rx.getFileType();
            doctorName = rx.getDoctorName();
        }

        var customer = order.getCustomer();
        String customerName = customer.getFullName() != null ? customer.getFullName() : customer.getUsername();

        return new OrderSummaryDto(
                order.getId(),
                String.format("ORD-%04d", order.getId()),
                orderType,
                customerName,
                customer.getUsername(),
                customer.getEmail(),
                customer.getPhone(),
                items,
                total,
                order.getStatus() != null ? order.getStatus().name() : "PENDING",
                paymentStatus,
                amountPaid,
                invoiceNumber,
                invoiceId,
                prescriptionId,
                prescriptionStatus,
                prescriptionImagePath,
                prescriptionFileName,
                prescriptionFileType,
                doctorName,
                order.getCreatedAt(),
                order.getDispensedAt(),
                order.getNotes()
        );
    }
}
