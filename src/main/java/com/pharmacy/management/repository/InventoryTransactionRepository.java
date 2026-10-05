package com.pharmacy.management.repository;

import com.pharmacy.management.entity.InventoryTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, Long> {
    List<InventoryTransaction> findAllByOrderByCreatedAtDesc();
    List<InventoryTransaction> findByMedicineIdOrderByCreatedAtDesc(Long medicineId);
    void deleteByMedicineId(Long medicineId);
    boolean existsByMedicineId(Long medicineId);
}
