package com.pharmacy.management.dto;

import com.pharmacy.management.entity.Order;
import jakarta.validation.constraints.NotNull;

public record OrderStatusRequest(@NotNull Order.Status status) {
}
