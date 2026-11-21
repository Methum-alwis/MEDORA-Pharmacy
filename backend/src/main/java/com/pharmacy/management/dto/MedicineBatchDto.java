package com.pharmacy.management.dto;

import com.pharmacy.management.entity.MedicineBatch;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record MedicineBatchDto(
        Long id,
        Long medicineId,
        String medicineName,
        String batchNumber,
        Integer quantity,
        Integer initialQuantity,
        LocalDate expiryDate,
        LocalDateTime receivedAt,
        String supplier,
        String notes,
        boolean active,
        String expiryStatus
) {
    public MedicineBatchDto(Long id, Long medicineId, String medicineName, String batchNumber,
                            Integer quantity, Integer initialQuantity, LocalDate expiryDate,
                            LocalDateTime receivedAt, String supplier, String notes, boolean active) {
        this(id, medicineId, medicineName, batchNumber, quantity, initialQuantity, expiryDate, receivedAt, supplier, notes, active, computeExpiryStatus(expiryDate));
    }

    public static String computeExpiryStatus(LocalDate expiryDate) {
        if (expiryDate == null) return "VALID";
        LocalDate today = LocalDate.now();
        if (expiryDate.isBefore(today)) {
            return "EXPIRED";
        } else if (!expiryDate.isAfter(today.plusDays(30))) {
            return "EXPIRING_SOON";
        } else {
            return "VALID";
        }
    }

    public static MedicineBatchDto from(MedicineBatch batch) {
        if (batch == null) return null;
        return new MedicineBatchDto(
                batch.getId(),
                batch.getMedicine() != null ? batch.getMedicine().getId() : null,
                batch.getMedicine() != null ? batch.getMedicine().getName() : null,
                batch.getBatchNumber(),
                batch.getQuantity(),
                batch.getInitialQuantity(),
                batch.getExpiryDate(),
                batch.getReceivedAt(),
                batch.getSupplier(),
                batch.getNotes(),
                batch.isActive(),
                computeExpiryStatus(batch.getExpiryDate())
        );
    }
}
