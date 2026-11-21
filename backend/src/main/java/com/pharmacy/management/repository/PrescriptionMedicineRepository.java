package com.pharmacy.management.repository;

import com.pharmacy.management.entity.Prescription;
import com.pharmacy.management.entity.PrescriptionMedicine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PrescriptionMedicineRepository extends JpaRepository<PrescriptionMedicine, Long> {
    List<PrescriptionMedicine> findByPrescriptionOrderByIdAsc(Prescription prescription);
    List<PrescriptionMedicine> findByPrescriptionIdOrderByIdAsc(Long prescriptionId);
    boolean existsByMedicineId(Long medicineId);
}

