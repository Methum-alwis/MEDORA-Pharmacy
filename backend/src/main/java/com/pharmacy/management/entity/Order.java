package com.pharmacy.management.entity;


import com.pharmacy.management.entity.User;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "pharmacy_orders")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Order {
    public enum Status {
        PENDING,
        NEW,
        CONFIRMED,
        PROCESSING,
        READY,
        DISPENSED,
        COMPLETED,
        CANCELLED;

        public boolean isPendingOrNew() {
            return this == PENDING || this == NEW;
        }

        public boolean isCompletedOrDispensed() {
            return this == COMPLETED || this == DISPENSED;
        }
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "prescription_id")
    private Prescription prescription;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private Status status = Status.PENDING;

    @Column(length = 1000)
    private String notes;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime dispensedAt;

    @Builder.Default
    @Column(name = "stock_reserved", nullable = false)
    private boolean stockReserved = false;

    @OneToMany(fetch = FetchType.EAGER, mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    @JsonManagedReference
    @Builder.Default
    private List<OrderItem> items = new ArrayList<>();

    public void addItem(OrderItem item) {
        items.add(item);
        item.setOrder(this);
    }
}
