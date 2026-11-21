package com.pharmacy.management.controller;

import com.pharmacy.management.dto.BillCalculationResponse;
import com.pharmacy.management.dto.CalculateBillRequest;
import com.pharmacy.management.dto.PaymentRequest;
import com.pharmacy.management.entity.Invoice;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.service.BillingService;
import com.pharmacy.management.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/billing")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('CASHIER', 'ADMIN')")
public class BillingController {
    private final BillingService billingService;
    private final UserService userService;

    @GetMapping("/invoices")
    public List<Invoice> invoices() { return billingService.list(); }

    @PostMapping("/calculate")
    public ResponseEntity<BillCalculationResponse> calculate(@Valid @RequestBody CalculateBillRequest request) {
        return ResponseEntity.ok(billingService.calculateBill(request));
    }

    @GetMapping("/calculate/order/{orderId}")
    public ResponseEntity<BillCalculationResponse> calculateOrder(
            @PathVariable Long orderId,
            @RequestParam(required = false) BigDecimal discount,
            @RequestParam(required = false, defaultValue = "AMOUNT") String discountType,
            @RequestParam(required = false) BigDecimal taxRate,
            @RequestParam(required = false) BigDecimal amountPaid) {
        return ResponseEntity.ok(billingService.calculateOrderBill(orderId, discount, discountType, taxRate, amountPaid));
    }

    @PostMapping("/invoices")
    public ResponseEntity<Invoice> generate(@RequestParam Long orderId,
                                            @RequestParam(required = false) BigDecimal discount,
                                            @RequestParam(required = false, defaultValue = "AMOUNT") String discountType,
                                            @RequestParam(required = false) BigDecimal taxRate,
                                            Authentication authentication) {
        User staff = currentUser(authentication);
        return ResponseEntity.ok(billingService.generate(orderId, discount, discountType, taxRate, staff));
    }

    @PostMapping("/create-bill")
    public ResponseEntity<Invoice> createBill(@Valid @RequestBody com.pharmacy.management.dto.CreateBillRequest request,
                                              Authentication authentication) {
        User staff = currentUser(authentication);
        return ResponseEntity.ok(billingService.createBill(request, staff));
    }

    @PostMapping("/invoices/{id}/payments")
    public Invoice payment(@PathVariable Long id, @Valid @RequestBody PaymentRequest request, Authentication authentication) {
        User staff = currentUser(authentication);
        return billingService.recordPayment(id, request, staff);
    }

    @GetMapping(value = "/invoices/{id}/receipt", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> receipt(@PathVariable Long id) {
        return ResponseEntity.ok(billingService.receipt(id));
    }

    @GetMapping("/sales/search")
    public List<com.pharmacy.management.dto.SalesRecordDto> searchSales(
            @RequestParam(required = false) Long orderId,
            @RequestParam(required = false) String customer,
            @RequestParam(required = false) com.pharmacy.management.entity.Payment.Method paymentMethod,
            @RequestParam(required = false) String transactionReference,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate fromDate,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate toDate
    ) {
        java.time.LocalDateTime start = fromDate != null ? fromDate.atStartOfDay() : null;
        java.time.LocalDateTime end = toDate != null ? toDate.atTime(java.time.LocalTime.MAX) : null;
        return billingService.searchSalesRecords(orderId, customer, paymentMethod, transactionReference, start, end);
    }

    private User currentUser(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new com.pharmacy.management.exception.ValidationException("Authentication required to access billing services.");
        }
        return userService.getUserByUsername(authentication.getName());
    }
}
