package com.pharmacy.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.security.access.prepost.PreAuthorize;

@Controller
public class MedicinePageController {
    @GetMapping({"/inventory", "/inventory/{id}"})
    @PreAuthorize("hasAnyRole('PHARMACIST', 'ADMIN')")
    public String inventoryPage() {
        return "inventory";
    }

    @GetMapping({"/medicines", "/medicines/{id}"})
    @PreAuthorize("hasAnyRole('PHARMACIST', 'ADMIN')")
    public String medicinesPage() {
        return "medicines";
    }
}
