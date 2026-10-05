package com.pharmacy.management.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class CashierPageController {
    @GetMapping("/cashier/login")
    public String login() { return "auth/cashier-login"; }

    @GetMapping("/cashier/dashboard")
    @PreAuthorize("hasRole('CASHIER')")
    public String dashboard(Model model) {
        model.addAttribute("activeTab", "cashier-dashboard");
        return "cashier/dashboard";
    }

    @GetMapping("/cashier/orders")
    @PreAuthorize("hasRole('CASHIER')")
    public String orders(Model model) {
        model.addAttribute("activeTab", "cashier-orders");
        return "orders";
    }

    @GetMapping("/cashier/order-history")
    @PreAuthorize("hasRole('CASHIER')")
    public String orderHistory(Model model) {
        model.addAttribute("activeTab", "order-history");
        return "orders";
    }

    @GetMapping("/cashier/orders/{id}")
    @PreAuthorize("hasRole('CASHIER')")
    public String orderDetails(Model model) {
        model.addAttribute("activeTab", "orders");
        return "staff-order-details";
    }

    @GetMapping({"/cashier/invoices", "/cashier/invoices/{id}", "/cashier/payments", "/cashier/receipts/{id}"})
    @PreAuthorize("hasRole('CASHIER')")
    public String billing(Model model) {
        model.addAttribute("activeTab", "billing");
        return "billing";
    }

    @GetMapping({"/cashier/sales", "/cashier/sales/{id}"})
    @PreAuthorize("hasRole('CASHIER')")
    public String sales(Model model) {
        model.addAttribute("activeTab", "sales");
        return "sales";
    }
}