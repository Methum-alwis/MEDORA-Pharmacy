package com.pharmacy.management.repository;

import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.entity.MedicineBatch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface MedicineBatchRepository extends JpaRepository<MedicineBatch, Long> {

    List<MedicineBatch> findByMedicineOrderByExpiryDateAsc(Medicine medicine);

    List<MedicineBatch> findByMedicineIdOrderByExpiryDateAsc(Long medicineId);

    List<MedicineBatch> findByMedicineAndQuantityGreaterThanAndActiveTrueOrderByExpiryDateAsc(Medicine medicine, int minQuantity);

    List<MedicineBatch> findByMedicineIdAndQuantityGreaterThanAndActiveTrueOrderByExpiryDateAsc(Long medicineId, int minQuantity);

    List<MedicineBatch> findByExpiryDateBeforeAndActiveTrue(LocalDate date);

    List<MedicineBatch> findByExpiryDateBetweenAndActiveTrueOrderByExpiryDateAsc(LocalDate start, LocalDate end);

    void deleteByMedicineId(Long medicineId);

    boolean existsByMedicineId(Long medicineId);
}

