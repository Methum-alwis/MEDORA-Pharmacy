package com.pharmacy.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.security.access.prepost.PreAuthorize;

@Controller
public class BillingPageController {
    @GetMapping("/billing")
    @PreAuthorize("hasAnyRole('CASHIER', 'ADMIN')")
    public String billingPage() {
        return "billing";
    }

    @GetMapping("/reports")
    @PreAuthorize("hasRole('ADMIN')")
    public String reportsPage() {
        return "reports";
    }

    @GetMapping({"/sales", "/admin/sales"})
    @PreAuthorize("hasAnyRole('CASHIER', 'ADMIN')")
    public String salesPage() {
        return "sales";
    }
}
