package com.pharmacy.management.repository;

import com.pharmacy.management.entity.Invoice;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    List<Invoice> findAllByOrderByCreatedAtDesc();
    Optional<Invoice> findByOrderId(Long orderId);
    Optional<Invoice> findByIdAndCustomerId(Long id, Long customerId);
    List<Invoice> findByCreatedAtBetweenOrderByCreatedAtDesc(LocalDateTime from, LocalDateTime to);

    @Query("select coalesce(sum(i.amountPaid), 0) from Invoice i where i.status <> :voidStatus and i.createdAt >= :from and i.createdAt < :to")
    BigDecimal sumPaidBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to,
                              @Param("voidStatus") Invoice.Status voidStatus);

    @Query("select coalesce(sum(i.total), 0) from Invoice i where i.status <> :voidStatus and i.createdAt >= :from and i.createdAt < :to")
    BigDecimal sumTotalBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to,
                               @Param("voidStatus") Invoice.Status voidStatus);
}
