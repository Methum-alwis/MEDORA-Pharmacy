package com.pharmacy.management.repository;

import com.pharmacy.management.entity.Order;
import com.pharmacy.management.entity.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.time.LocalDateTime;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findAllByOrderByCreatedAtDesc();
    List<Order> findByCustomerOrderByCreatedAtDesc(User customer);
    List<Order> findByStatusOrderByCreatedAtDesc(Order.Status status);

        @Query("""
                        select distinct o from Order o
                        join fetch o.customer c
                        left join fetch o.items i
                        left join fetch i.medicine
                        where (:orderId is null or o.id = :orderId)
                            and (:query is null or lower(c.username) like lower(concat('%', :query, '%'))
                                     or lower(coalesce(c.fullName, '')) like lower(concat('%', :query, '%'))
                                     or lower(c.email) like lower(concat('%', :query, '%'))
                                     or lower(coalesce(c.phone, '')) like lower(concat('%', :query, '%')))
                            and (:status is null or o.status = :status)
                            and (:orderType is null or :orderType = ''
                                     or (:orderType = 'PRESCRIPTION' and o.prescription is not null)
                                     or (:orderType = 'NORMAL' and o.prescription is null))
                            and (:fromDate is null or o.createdAt >= :fromDate)
                            and (:toDate is null or o.createdAt < :toDate)
                        order by o.createdAt desc
                        """)
        List<Order> searchStaff(@Param("orderId") Long orderId,
                                @Param("query") String query,
                                @Param("status") Order.Status status,
                                @Param("orderType") String orderType,
                                @Param("fromDate") LocalDateTime fromDate,
                                @Param("toDate") LocalDateTime toDate);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o left join fetch o.items i join fetch i.medicine where o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") Long id);

    @Query("select distinct o from Order o left join fetch o.items i join fetch i.medicine where o.id = :id")
    Optional<Order> findByIdWithItems(@Param("id") Long id);

    Optional<Order> findFirstByCustomerAndStatusOrderByCreatedAtDesc(User customer, Order.Status status);

    Optional<Order> findFirstByPrescription(com.pharmacy.management.entity.Prescription prescription);

    Optional<Order> findFirstByPrescriptionId(Long prescriptionId);

    List<Order> findByPrescription(com.pharmacy.management.entity.Prescription prescription);
}

