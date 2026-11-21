package com.pharmacy.management.dto;

import java.util.List;

public record UpdateStockResponse(
        Long medicineId,
        String medicineName,
        Long batchId,
        String batchNumber,
        Integer previousQuantity,
        Integer newQuantity,
        Integer totalStockQuantity,
        String status,
        String message,
        List<MedicineBatchDto> batches
) {
    public boolean isSuccess() {
        return true;
    }

    public Integer getTotalStock() {
        return totalStockQuantity;
    }

    public Long getMedicineId() {
        return medicineId;
    }

    public String getMedicineName() {
        return medicineName;
    }

    public Long getBatchId() {
        return batchId;
    }

    public String getBatchNumber() {
        return batchNumber;
    }

    public Integer getPreviousQuantity() {
        return previousQuantity;
    }

    public Integer getNewQuantity() {
        return newQuantity;
    }

    public String getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }

    public List<MedicineBatchDto> getBatches() {
        return batches;
    }
}
