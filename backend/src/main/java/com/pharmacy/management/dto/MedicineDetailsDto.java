package com.pharmacy.management.dto;

import com.pharmacy.management.entity.Category;
import com.pharmacy.management.entity.Medicine;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record MedicineDetailsDto(
        Long id,
        String name,
        String genericName,
        String sku,
        Category category,
        String categoryName,
        String description,
        BigDecimal price,
        BigDecimal unitPrice,
        Integer availableStock,
        Integer stockQuantity,
        Integer minimumStock,
        LocalDate expiryDate,
        String status,
        boolean active,
        boolean prescriptionRequired,
        String imageUrl,
        List<MedicineBatchDto> batches
) {
    public static MedicineDetailsDto of(Medicine medicine, List<MedicineBatchDto> batches) {
        if (medicine == null) {
            return null;
        }

        LocalDate today = LocalDate.now();
        int available;
        if (batches != null && !batches.isEmpty()) {
            available = batches.stream()
                    .filter(b -> b.active() && b.quantity() != null && b.quantity() > 0)
                    .filter(b -> b.expiryDate() == null || !b.expiryDate().isBefore(today))
                    .mapToInt(MedicineBatchDto::quantity)
                    .sum();
        } else if (medicine.getExpiryDate() != null && medicine.getExpiryDate().isBefore(today)) {
            available = 0;
        } else {
            available = medicine.getStockQuantity() != null ? Math.max(0, medicine.getStockQuantity()) : 0;
        }

        String status;
        if (!medicine.isActive()) {
            status = "INACTIVE";
        } else if (available <= 0) {
            status = "OUT_OF_STOCK";
        } else if (available <= (medicine.getMinimumStock() != null ? medicine.getMinimumStock() : 10)) {
            status = "LOW_STOCK";
        } else {
            status = "IN_STOCK";
        }

        String categoryName = medicine.getCategory() != null ? medicine.getCategory().getName() : "Uncategorized";

        return new MedicineDetailsDto(
                medicine.getId(),
                medicine.getName(),
                medicine.getGenericName(),
                medicine.getSku(),
                medicine.getCategory(),
                categoryName,
                medicine.getDescription(),
                medicine.getUnitPrice(),
                medicine.getUnitPrice(),
                available,
                medicine.getStockQuantity(),
                medicine.getMinimumStock(),
                medicine.getExpiryDate(),
                status,
                medicine.isActive(),
                medicine.isPrescriptionRequired(),
                medicine.getImageUrl(),
                batches != null ? batches : List.of()
        );
    }
}
