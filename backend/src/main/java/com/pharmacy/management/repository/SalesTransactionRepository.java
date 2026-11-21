package com.pharmacy.management.repository;

import com.pharmacy.management.entity.Payment;
import com.pharmacy.management.entity.SalesTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface SalesTransactionRepository extends JpaRepository<SalesTransaction, Long> {
    List<SalesTransaction> findAllByOrderByCreatedAtDesc();
    Optional<SalesTransaction> findByInvoiceId(Long invoiceId);

    @Query("""
        select distinct st from SalesTransaction st
        join fetch st.invoice inv
        left join fetch inv.order ord
        join fetch st.customer cust
        left join fetch st.cashier cash
        where (:orderId is null or ord.id = :orderId)
          and (:customerQuery is null or lower(cust.username) like lower(concat('%', :customerQuery, '%'))
               or lower(coalesce(cust.fullName, '')) like lower(concat('%', :customerQuery, '%'))
               or lower(cust.email) like lower(concat('%', :customerQuery, '%')))
          and (:paymentMethod is null or st.paymentMethod = :paymentMethod)
          and (:fromDate is null or st.createdAt >= :fromDate)
          and (:toDate is null or st.createdAt <= :toDate)
        order by st.createdAt desc
    """)
    List<SalesTransaction> searchSales(
            @Param("orderId") Long orderId,
            @Param("customerQuery") String customerQuery,
            @Param("paymentMethod") Payment.Method paymentMethod,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate
    );
}