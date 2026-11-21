package com.pharmacy.management.repository;

import com.pharmacy.management.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByInvoiceId(Long invoiceId);
    List<Payment> findByInvoiceIdOrderByPaidAtDesc(Long invoiceId);
    boolean existsByInvoiceIdAndStatus(Long invoiceId, Payment.Status status);
    boolean existsByInvoiceIdAndTransactionReference(Long invoiceId, String transactionReference);
    Optional<Payment> findFirstByInvoiceIdAndTransactionReference(Long invoiceId, String transactionReference);
    List<Payment> findByPaidAtBetweenAndStatus(LocalDateTime from, LocalDateTime to, Payment.Status status);
}
