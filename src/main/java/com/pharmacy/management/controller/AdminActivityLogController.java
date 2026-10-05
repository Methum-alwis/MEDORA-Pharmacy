package com.pharmacy.management.controller;

import com.pharmacy.management.entity.ActivityLog;
import com.pharmacy.management.service.ActivityLogService;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Controller for Admin Activity Logs management and audit trail (US-14).
 * Allows filtering and searching by Username, Role, Action, and Date.
 */
@Controller
@RequiredArgsConstructor
public class AdminActivityLogController {

    private final ActivityLogService activityLogService;

    private static final List<String> AVAILABLE_ROLES = List.of(
            "ADMIN", "PHARMACIST", "CASHIER", "CUSTOMER"
    );

    private static final List<String> AVAILABLE_ACTIONS = List.of(
            "LOGIN", "LOGOUT", "REGISTER", "PASSWORD_RESET", "ADMIN_PASSWORD_RESET",
            "PASSWORD_CHANGE", "PROFILE_UPDATE", "USER_ACTIVATED", "USER_DEACTIVATED",
            "USER_DELETED", "ROLE_ASSIGNED", "USER_UPDATED", "PRESCRIPTION_UPLOADED",
            "PRESCRIPTION_VERIFIED", "PRESCRIPTION_REJECTED", "ORDER_DISPENSED"
    );

    @GetMapping("/admin/activity-logs")
    @PreAuthorize("hasRole('ADMIN')")
    public String viewActivityLogs(
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            Model model) {

        List<ActivityLog> logs = activityLogService.searchLogs(username, role, action, date);

        long loginCount = logs.stream().filter(l -> "LOGIN".equalsIgnoreCase(l.getAction())).count();
        long logoutCount = logs.stream().filter(l -> "LOGOUT".equalsIgnoreCase(l.getAction())).count();

        model.addAttribute("logs", logs);
        model.addAttribute("username", username != null ? username : "");
        model.addAttribute("selectedRole", role != null ? role : "");
        model.addAttribute("selectedAction", action != null ? action : "");
        model.addAttribute("selectedDate", date != null ? date.toString() : "");
        model.addAttribute("roles", AVAILABLE_ROLES);
        model.addAttribute("actions", AVAILABLE_ACTIONS);
        model.addAttribute("totalLogs", logs.size());
        model.addAttribute("loginCount", loginCount);
        model.addAttribute("logoutCount", logoutCount);

        return "admin/activity-logs";
    }

    @GetMapping("/api/admin/activity-logs")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseBody
    public ResponseEntity<List<ActivityLogDto>> getFilteredLogsApi(
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {

        List<ActivityLog> logs = activityLogService.searchLogs(username, role, action, date);

        List<ActivityLogDto> dtos = logs.stream().map(log -> ActivityLogDto.builder()
                .id(log.getId())
                .userId(log.getUserId())
                .username(log.getDisplayUsername())
                .fullName(log.getDisplayFullName())
                .email(log.getDisplayEmail())
                .role(log.getDisplayRole())
                .action(log.getAction())
                .description(log.getDescription())
                .ipAddress(log.getIpAddress())
                .timestamp(log.getTimestamp())
                .build()
        ).toList();

        return ResponseEntity.ok(dtos);
    }

    @Data
    @Builder
    public static class ActivityLogDto {
        private Long id;
        private Long userId;
        private String username;
        private String fullName;
        private String email;
        private String role;
        private String action;
        private String description;
        private String ipAddress;
        private LocalDateTime timestamp;
    }
}
