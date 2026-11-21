package com.pharmacy.management.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Historical audit log of sent low-stock alert emails (US20).
 */
@Entity
@Table(name = "stock_alert_logs")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockAlertLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "medicine_id", nullable = false)
    private Medicine medicine;

    @Column(name = "medicine_name", nullable = false, length = 120)
    private String medicineName;

    @Column(name = "available_stock", nullable = false)
    private Integer availableStock;

    @Column(name = "threshold", nullable = false)
    private Integer threshold;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(name = "recipient_email", nullable = false, length = 150)
    private String recipientEmail;

    @Column(name = "sent_at", nullable = false)
    @Builder.Default
    private LocalDateTime sentAt = LocalDateTime.now();
}
