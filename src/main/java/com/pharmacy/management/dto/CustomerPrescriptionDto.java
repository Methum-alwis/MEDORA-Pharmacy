package com.pharmacy.management.dto;

import com.pharmacy.management.entity.Prescription;

import java.time.LocalDateTime;
import java.util.List;

public record CustomerPrescriptionDto(
        Long id,
        LocalDateTime createdAt,
        String status,
        String doctorName,
        String patientName,
        String notes,
        String fileName,
        String filePath,
        String rejectionReason,
        String reviewRemarks,
        LocalDateTime reviewedAt,
        Long relatedOrderId,
        List<PrescriptionMedicineDto> medicines
) {
    public record PrescriptionMedicineDto(Long id, String medicineName, Integer quantity) {}

    public static CustomerPrescriptionDto from(Prescription prescription) {
        List<PrescriptionMedicineDto> medDtos = prescription.getMedicines() == null ? List.of() :
                prescription.getMedicines().stream()
                        .map(m -> new PrescriptionMedicineDto(m.getId(), m.getMedicineName(), m.getQuantity()))
                        .toList();

        return new CustomerPrescriptionDto(
                prescription.getId(),
                prescription.getCreatedAt(),
                prescription.getStatus().name(),
                prescription.getDoctorName(),
                prescription.getPatientName() != null ? prescription.getPatientName()
                        : (prescription.getPatient() != null ? prescription.getPatient().getFullName() : null),
                prescription.getNotes(),
                prescription.getFileName(),
                prescription.getFilePath(),
                prescription.getRejectionReason(),
                prescription.getReviewRemarks(),
                prescription.getReviewedAt(),
                prescription.getRelatedOrderId(),
                medDtos
        );
    }
}