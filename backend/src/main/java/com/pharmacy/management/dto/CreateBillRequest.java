package com.pharmacy.management.dto;

import com.pharmacy.management.entity.Payment;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.math.BigDecimal;
import java.util.List;

public record CreateBillRequest(
        Long customerId,
        String customerNotes,

        @NotEmpty(message = "At least one medication item must be added to the bill.")
        List<@Valid CreateBillItemRequest> items,

        BigDecimal discount,
        String discountType,
        BigDecimal taxRate,
        Payment.Method paymentMethod,
        BigDecimal amountPaid,
        String paymentReference
) {
    // Convenience constructor for backwards compatibility without discountType
    public CreateBillRequest(
            Long customerId,
            String customerNotes,
            List<CreateBillItemRequest> items,
            BigDecimal discount,
            BigDecimal taxRate,
            Payment.Method paymentMethod,
            BigDecimal amountPaid,
            String paymentReference
    ) {
        this(customerId, customerNotes, items, discount, "AMOUNT", taxRate, paymentMethod, amountPaid, paymentReference);
    }
}
