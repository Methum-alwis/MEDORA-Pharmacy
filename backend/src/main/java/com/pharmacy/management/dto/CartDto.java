package com.pharmacy.management.dto;

import com.pharmacy.management.entity.Cart;
import java.math.BigDecimal;
import java.util.List;

public record CartDto(List<Item> items, BigDecimal total) {
    public static CartDto from(Cart cart) {
        List<Item> items = cart.getItems().stream().map(item -> new Item(
                item.getId(), item.getMedicine().getId(), item.getMedicine().getName(), item.getMedicine().getImageUrl(),
                item.getQuantity(), item.getMedicine().getUnitPrice(),
                item.getMedicine().getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())))).toList();
        return new CartDto(items, items.stream().map(Item::subtotal).reduce(BigDecimal.ZERO, BigDecimal::add));
    }
    public record Item(Long id, Long medicineId, String medicine, String imageUrl, Integer quantity,
                       BigDecimal unitPrice, BigDecimal subtotal) { }
}