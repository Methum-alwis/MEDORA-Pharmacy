package com.pharmacy.management.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "customer_cart_items", uniqueConstraints = @UniqueConstraint(columnNames = {"cart_id", "medicine_id"}))
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class CartItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cart_id", nullable = false)
    private Cart cart;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "medicine_id", nullable = false)
    private Medicine medicine;

    @Column(nullable = false)
    private Integer quantity;
}