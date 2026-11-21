package com.pharmacy.management.repository;

import com.pharmacy.management.entity.Prescription;
import com.pharmacy.management.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

@Repository
public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {
    List<Prescription> findAllByOrderByCreatedAtDesc();
    List<Prescription> findByPatientOrderByCreatedAtDesc(User patient);
    List<Prescription> findByStatusOrderByCreatedAtDesc(Prescription.Status status);

    @Query("select distinct p from Prescription p left join fetch p.medicines where p.id = :id")
    Optional<Prescription> findByIdWithMedicines(@Param("id") Long id);

    @Query("""
        select distinct p from Prescription p
        join fetch p.patient c
        left join fetch p.medicines m
        where (:prescriptionId is null or p.id = :prescriptionId)
          and (:customerQuery is null or lower(c.username) like lower(concat('%', :customerQuery, '%'))
               or lower(coalesce(c.fullName, '')) like lower(concat('%', :customerQuery, '%'))
               or lower(coalesce(p.patientName, '')) like lower(concat('%', :customerQuery, '%'))
               or lower(c.email) like lower(concat('%', :customerQuery, '%')))
          and (:status is null or p.status = :status)
          and (:fromDate is null or p.createdAt >= :fromDate)
          and (:toDate is null or p.createdAt < :toDate)
        order by p.createdAt desc
    """)
    List<Prescription> searchPrescriptions(
        @Param("prescriptionId") Long prescriptionId,
        @Param("customerQuery") String customerQuery,
        @Param("status") Prescription.Status status,
        @Param("fromDate") java.time.LocalDateTime fromDate,
        @Param("toDate") java.time.LocalDateTime toDate);
}

