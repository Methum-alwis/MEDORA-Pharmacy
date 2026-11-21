package com.pharmacy.management.service;

import com.pharmacy.management.entity.ActivityLog;
import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.repository.ActivityLogRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Handles writing and reading activity log entries (US-14).
 */
@Service
@RequiredArgsConstructor
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;

    @Transactional
    public void log(User user, String action, String description, HttpServletRequest request) {
        String ip = request != null ? getClientIp(request) : "system";
        String username = user != null ? user.getUsername() : null;
        String fullName = user != null ? user.getFullName() : null;
        String email = user != null ? user.getEmail() : null;
        String role = (user != null && user.getRole() != null && user.getRole().getName() != null)
                ? user.getRole().getName().name() : null;
        Long userId = user != null ? user.getId() : null;

        ActivityLog entry = ActivityLog.builder()
                .user(user)
                .recordedUserId(userId)
                .username(username)
                .fullName(fullName)
                .email(email)
                .role(role)
                .action(action)
                .description(description)
                .ipAddress(ip)
                .build();
        activityLogRepository.save(entry);
    }

    @Transactional
    public void log(User user, String action, String description) {
        log(user, action, description, null);
    }

    public List<ActivityLog> getRecentLogs() {
        return activityLogRepository.findTop20ByOrderByTimestampDesc();
    }

    public List<ActivityLog> getLogsForUser(User user) {
        return activityLogRepository.findByUserOrderByTimestampDesc(user);
    }

    public List<ActivityLog> searchLogs(String username, String role, String action, LocalDate date) {
        Specification<ActivityLog> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            Join<ActivityLog, User> userJoin = root.join("user", JoinType.LEFT);
            Join<User, Role> roleJoin = userJoin.join("role", JoinType.LEFT);

            if (username != null && !username.trim().isEmpty()) {
                String pattern = "%" + username.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("username")), pattern),
                        cb.like(cb.lower(userJoin.get("username")), pattern)
                ));
            }

            if (role != null && !role.trim().isEmpty() && !"ALL".equalsIgnoreCase(role.trim())) {
                String roleUpper = role.trim().toUpperCase();
                predicates.add(cb.or(
                        cb.equal(cb.upper(root.get("role")), roleUpper),
                        cb.equal(cb.upper(roleJoin.get("name").as(String.class)), roleUpper)
                ));
            }

            if (action != null && !action.trim().isEmpty() && !"ALL".equalsIgnoreCase(action.trim())) {
                predicates.add(cb.equal(cb.upper(root.get("action")), action.trim().toUpperCase()));
            }

            if (date != null) {
                LocalDateTime startOfDay = date.atStartOfDay();
                LocalDateTime endOfDay = date.atTime(LocalTime.MAX);
                predicates.add(cb.between(root.get("timestamp"), startOfDay, endOfDay));
            }

            query.orderBy(cb.desc(root.get("timestamp")));
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return activityLogRepository.findAll(spec);
    }

    @Transactional
    public void clearUserReference(Long userId) {
        activityLogRepository.clearUserReference(userId);
    }

    private String getClientIp(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
