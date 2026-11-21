package com.pharmacy.management.repository;

import com.pharmacy.management.entity.SavedCard;
import com.pharmacy.management.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SavedCardRepository extends JpaRepository<SavedCard, Long> {
    List<SavedCard> findByCustomerAndActiveTrueOrderByIsDefaultDescCreatedAtDesc(User customer);
    Optional<SavedCard> findByIdAndCustomerAndActiveTrue(Long id, User customer);
    Optional<SavedCard> findByCustomerAndIsDefaultTrueAndActiveTrue(User customer);

    @Modifying
    @Query("update SavedCard c set c.isDefault = false where c.customer = :customer")
    void clearDefaultStatusForCustomer(@Param("customer") User customer);
}
