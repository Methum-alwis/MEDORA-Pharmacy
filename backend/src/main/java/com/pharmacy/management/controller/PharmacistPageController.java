package com.pharmacy.management.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

import org.springframework.ui.Model;

@Controller
@PreAuthorize("hasRole('PHARMACIST')")
public class PharmacistPageController {
    @GetMapping("/pharmacist/dashboard")
    public String dashboard(Model model) {
        model.addAttribute("activeTab", "dashboard");
        return "pharmacist/dashboard";
    }

    @GetMapping({"/pharmacist/medicines", "/pharmacist/medicines/add", "/pharmacist/medicines/{id}", "/pharmacist/medicines/{id}/edit"})
    public String medicines(Model model) {
        model.addAttribute("activeTab", "medicines");
        return "medicines";
    }

    @GetMapping({"/pharmacist/inventory", "/pharmacist/inventory/{id}", "/pharmacist/inventory/low-stock", "/pharmacist/inventory/expiry", "/pharmacist/inventory/history"})
    public String inventory(Model model) {
        model.addAttribute("activeTab", "inventory");
        return "inventory";
    }

    @GetMapping({"/pharmacist/prescriptions", "/pharmacist/prescriptions/{id}", "/pharmacist/prescription-history"})
    public String prescriptions(Model model) {
        model.addAttribute("activeTab", "prescriptions");
        return "pharmacist/prescriptions";
    }

    @GetMapping({"/pharmacist/orders", "/pharmacist/orders/create"})
    public String orders(Model model) {
        model.addAttribute("activeTab", "orders");
        return "orders";
    }

    @GetMapping("/pharmacist/order-history")
    public String orderHistory(Model model) {
        model.addAttribute("activeTab", "order-history");
        return "orders";
    }

    @GetMapping("/pharmacist/orders/{id}")
    public String orderDetails(Model model) {
        model.addAttribute("activeTab", "orders");
        return "staff-order-details";
    }
}
