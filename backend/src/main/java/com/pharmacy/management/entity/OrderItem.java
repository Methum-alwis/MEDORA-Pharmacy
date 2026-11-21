package com.pharmacy.management.entity;


import com.pharmacy.management.entity.Medicine;
import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "order_items")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    @JsonBackReference
    private Order order;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "medicine_id", nullable = false)
    private Medicine medicine;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "medicine_name", length = 120)
    private String medicineName;

    @Column(name = "unit_price", precision = 12, scale = 2)
    private java.math.BigDecimal unitPrice;

    @Column(name = "subtotal", precision = 12, scale = 2)
    private java.math.BigDecimal subtotal;

    @PrePersist
    @PreUpdate
    public void syncCalculatedFields() {
        if (medicine != null) {
            if (medicineName == null || medicineName.isBlank()) {
                medicineName = medicine.getName();
            }
            if (unitPrice == null) {
                unitPrice = medicine.getUnitPrice();
            }
        }
        if (unitPrice != null && quantity != null) {
            subtotal = unitPrice.multiply(java.math.BigDecimal.valueOf(quantity));
        }
    }

    public String getMedicineName() {
        if (medicineName != null && !medicineName.isBlank()) {
            return medicineName;
        }
        return medicine != null ? medicine.getName() : null;
    }

    public java.math.BigDecimal getUnitPrice() {
        if (unitPrice != null) {
            return unitPrice;
        }
        return medicine != null ? medicine.getUnitPrice() : java.math.BigDecimal.ZERO;
    }

    public java.math.BigDecimal getSubtotal() {
        if (subtotal != null) {
            return subtotal;
        }
        if (getUnitPrice() != null && quantity != null) {
            return getUnitPrice().multiply(java.math.BigDecimal.valueOf(quantity));
        }
        return java.math.BigDecimal.ZERO;
    }
}
