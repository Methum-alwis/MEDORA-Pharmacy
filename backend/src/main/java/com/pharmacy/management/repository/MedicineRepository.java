package com.pharmacy.management.repository;

import com.pharmacy.management.entity.Medicine;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MedicineRepository extends JpaRepository<Medicine, Long> {
    List<Medicine> findByNameContainingIgnoreCaseOrSkuContainingIgnoreCase(String name, String sku);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from Medicine m where m.id = :id")
    Optional<Medicine> findByIdForUpdate(@Param("id") Long id);

    /** All active (available) medicines for the customer shop */
    List<Medicine> findByActiveTrue();

    /** Active medicines filtered by category ID */
    List<Medicine> findByCategoryIdAndActiveTrue(Long categoryId);

    /** Active medicines searched by name or SKU */
    List<Medicine> findByActiveTrueAndNameContainingIgnoreCase(String name);

    /** Single active medicine by ID */
    Optional<Medicine> findByIdAndActiveTrue(Long id);

    /** Distinct active categories for active medicines */
    @Query("select distinct m.category from Medicine m where m.active = true and m.category is not null order by m.category.name asc")
    List<com.pharmacy.management.entity.Category> findDistinctActiveCategories();

    Optional<Medicine> findFirstByNameIgnoreCase(String name);

    Optional<Medicine> findFirstByNameContainingIgnoreCase(String name);

    Optional<Medicine> findBySkuIgnoreCase(String sku);

    @Query("SELECT m FROM Medicine m WHERE " +
           "(:categoryId IS NULL OR m.category.id = :categoryId) AND " +
           "(:query IS NULL OR :query = '' OR LOWER(m.name) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(m.sku) LIKE LOWER(CONCAT('%', :query, '%'))) " +
           "ORDER BY m.id DESC")
    List<Medicine> searchStaff(@Param("query") String query, @Param("categoryId") Long categoryId);

    /** Active medicines searched across name, generic name, category, SKU, and description */
    @Query("SELECT m FROM Medicine m WHERE m.active = true AND " +
           "(:categoryId IS NULL OR m.category.id = :categoryId) AND " +
           "(:query IS NULL OR :query = '' OR " +
           "LOWER(m.name) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "(m.genericName IS NOT NULL AND LOWER(m.genericName) LIKE LOWER(CONCAT('%', :query, '%'))) OR " +
           "(m.sku IS NOT NULL AND LOWER(m.sku) LIKE LOWER(CONCAT('%', :query, '%'))) OR " +
           "(m.category IS NOT NULL AND LOWER(m.category.name) LIKE LOWER(CONCAT('%', :query, '%'))) OR " +
           "(m.description IS NOT NULL AND LOWER(m.description) LIKE LOWER(CONCAT('%', :query, '%'))))")
    List<Medicine> findActiveByQueryAndCategory(@Param("query") String query, @Param("categoryId") Long categoryId);
}


