package com.pharmacy.management.controller;

import com.pharmacy.management.dto.DashboardStats;
import com.pharmacy.management.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
@PreAuthorize("hasAnyRole('ADMIN', 'PHARMACIST', 'CASHIER')")
@RequiredArgsConstructor
public class DashboardStatsController {
    private final ReportService reportService;

    @GetMapping("/stats")
    public DashboardStats stats() {
        return reportService.dashboard();
    }
}
