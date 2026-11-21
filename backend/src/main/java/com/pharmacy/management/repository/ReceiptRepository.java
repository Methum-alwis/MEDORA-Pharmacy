package com.pharmacy.management.repository;

import com.pharmacy.management.entity.Receipt;
import com.pharmacy.management.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReceiptRepository extends JpaRepository<Receipt, Long> {
    Optional<Receipt> findByOrderId(Long orderId);
    Optional<Receipt> findByInvoiceId(Long invoiceId);
    Optional<Receipt> findByReceiptNumber(String receiptNumber);
    Optional<Receipt> findByIdAndCustomer(Long id, User customer);
    Optional<Receipt> findByOrderIdAndCustomer(Long orderId, User customer);
    List<Receipt> findByCustomerOrderByCreatedAtDesc(User customer);
    boolean existsByOrderId(Long orderId);
}
