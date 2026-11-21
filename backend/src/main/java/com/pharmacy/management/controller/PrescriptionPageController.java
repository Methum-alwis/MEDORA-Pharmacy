package com.pharmacy.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.ui.Model;

@Controller
public class PrescriptionPageController {
    @GetMapping("/admin/prescriptions")
    @PreAuthorize("hasRole('ADMIN')")
    public String adminPrescriptionsPage(Model model) {
        model.addAttribute("activeTab", "prescriptions");
        return "admin/prescriptions";
    }

    @GetMapping("/orders")
    @PreAuthorize("hasAnyRole('ADMIN', 'PHARMACIST', 'CASHIER')")
    public String ordersPage(Model model) {
        model.addAttribute("activeTab", "orders");
        return "orders";
    }

    @GetMapping({"/orders/history", "/order-history"})
    @PreAuthorize("hasAnyRole('ADMIN', 'PHARMACIST', 'CASHIER')")
    public String orderHistoryPage(Model model) {
        model.addAttribute("activeTab", "order-history");
        return "orders";
    }

    @GetMapping("/orders/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PHARMACIST', 'CASHIER')")
    public String orderDetailsPage(Model model) {
        model.addAttribute("activeTab", "orders");
        return "staff-order-details";
    }
}
