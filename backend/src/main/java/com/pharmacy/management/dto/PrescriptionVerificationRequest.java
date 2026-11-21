package com.pharmacy.management.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PrescriptionVerificationRequest {
    @Builder.Default
    private List<PrescriptionMedicineItemDto> items = new ArrayList<>();
    
    private String remarks;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PrescriptionMedicineItemDto {
        private Long medicineId;
        private String medicineName;
        private Integer quantity;
    }
}
