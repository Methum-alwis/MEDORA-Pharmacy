package com.pharmacy.management.controller;

import com.pharmacy.management.dto.DashboardStats;
import com.pharmacy.management.dto.InventoryReportItemDto;
import com.pharmacy.management.dto.SalesReport;
import com.pharmacy.management.dto.StockMovementDto;
import com.pharmacy.management.entity.Invoice;
import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'PHARMACIST')")
public class ReportController {
    private final ReportService reportService;

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/dashboard")
    public DashboardStats dashboard() { return reportService.dashboard(); }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/sales")
    public SalesReport sales(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                             @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return reportService.sales(from, to);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/sales/{period}")
    public SalesReport period(@PathVariable String period) { return reportService.period(period); }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/sales/history")
    public List<Invoice> history(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                 @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return reportService.salesHistory(from, to);
    }

    @GetMapping("/inventory")
    public List<Medicine> inventory() { return reportService.inventoryReport(); }

    @GetMapping("/inventory/detailed")
    public List<InventoryReportItemDto> detailedInventory() {
        return reportService.inventoryReportDetailed();
    }

    @GetMapping("/inventory/expired")
    public List<InventoryReportItemDto> expiredInventory() {
        return reportService.expiredInventoryReport();
    }

    @GetMapping("/inventory/movements")
    public List<StockMovementDto> stockMovements(@RequestParam(required = false) Long medicineId) {
        return reportService.stockMovements(medicineId);
    }
}
