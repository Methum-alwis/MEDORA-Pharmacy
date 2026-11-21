package com.pharmacy.management.repository;

import com.pharmacy.management.entity.StockAlertLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StockAlertLogRepository extends JpaRepository<StockAlertLog, Long> {
    List<StockAlertLog> findByMedicineIdOrderBySentAtDesc(Long medicineId);
    List<StockAlertLog> findAllByOrderBySentAtDesc();
}
