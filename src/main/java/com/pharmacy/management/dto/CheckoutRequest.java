package com.pharmacy.management.dto;

import com.pharmacy.management.entity.Payment;
import jakarta.validation.constraints.NotNull;

public record CheckoutRequest(@NotNull Payment.Method paymentMethod, Long prescriptionId) { }