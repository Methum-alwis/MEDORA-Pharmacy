package com.pharmacy.management.repository;

import com.pharmacy.management.entity.ActivityLog;
import com.pharmacy.management.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.data.repository.query.Param;

import java.util.List;

/**
 * ActivityLogRepository — stores and retrieves activity log entries (US-14).
 */
@Repository
public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long>, JpaSpecificationExecutor<ActivityLog> {

    List<ActivityLog> findTop20ByOrderByTimestampDesc();

    List<ActivityLog> findByUserOrderByTimestampDesc(User user);

    Page<ActivityLog> findAllByOrderByTimestampDesc(Pageable pageable);

    @Modifying
    @Query("update ActivityLog log set log.user = null where log.user.id = :userId")
    int clearUserReference(@Param("userId") Long userId);
}
