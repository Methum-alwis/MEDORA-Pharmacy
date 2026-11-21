package com.pharmacy.management.controller;

import com.pharmacy.management.dto.BillCalculationResponse;
import com.pharmacy.management.dto.CalculateBillRequest;
import com.pharmacy.management.dto.PaymentRequest;
import com.pharmacy.management.entity.Order;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.service.BillingService;
import com.pharmacy.management.service.OrderService;
import com.pharmacy.management.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cashier")
@PreAuthorize("hasRole('CASHIER')")
@RequiredArgsConstructor
public class CashierController {
    private final BillingService billingService;
    private final OrderService orderService;
    private final UserService userService;

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        var invoices = billingService.list();
        var orders = orderService.search(null, null);
        Map<String, Object> metrics = new LinkedHashMap<>();
        metrics.put("pendingOrders", orders.stream().filter(order -> order.getStatus() == Order.Status.PENDING || order.getStatus() == Order.Status.READY).count());
        metrics.put("invoices", invoices.size());
        metrics.put("paidInvoices", invoices.stream().filter(invoice -> invoice.getStatus().name().equals("PAID")).count());
        metrics.put("pendingPayments", invoices.stream().filter(invoice -> !invoice.getStatus().name().equals("PAID") && !invoice.getStatus().name().equals("VOID")).count());
        metrics.put("sales", billingService.sales().size());
        metrics.put("revenue", invoices.stream().filter(invoice -> invoice.getStatus().name().equals("PAID")).map(invoice -> invoice.getTotal()).reduce(BigDecimal.ZERO, BigDecimal::add));
        return metrics;
    }

    @GetMapping("/orders")
    public Object orders(@RequestParam(required = false) Order.Status status, @RequestParam(required = false) String query) {
        return orderService.search(status, query);
    }

    @GetMapping("/orders/{id}")
    public Order order(@PathVariable Long id) { return orderService.get(id); }

    @GetMapping("/invoices")
    public Object invoices() { return billingService.list(); }

    @GetMapping("/invoices/{id}")
    public Object invoice(@PathVariable Long id) { return billingService.get(id); }

    @PostMapping("/calculate")
    public BillCalculationResponse calculate(@Valid @RequestBody CalculateBillRequest request) {
        return billingService.calculateBill(request);
    }

    @GetMapping("/calculate/order/{orderId}")
    public BillCalculationResponse calculateOrder(
            @PathVariable Long orderId,
            @RequestParam(required = false) BigDecimal discount,
            @RequestParam(required = false, defaultValue = "AMOUNT") String discountType,
            @RequestParam(required = false) BigDecimal taxRate,
            @RequestParam(required = false) BigDecimal amountPaid) {
        return billingService.calculateOrderBill(orderId, discount, discountType, taxRate, amountPaid);
    }

    @PostMapping("/invoices")
    public Object generate(@RequestParam Long orderId,
                           @RequestParam(required = false) BigDecimal discount,
                           @RequestParam(required = false, defaultValue = "AMOUNT") String discountType,
                           @RequestParam(required = false) BigDecimal taxRate,
                           Authentication authentication) {
        return billingService.generate(orderId, discount, discountType, taxRate, currentUser(authentication));
    }

    @PostMapping("/bills")
    public Object createBill(@Valid @RequestBody com.pharmacy.management.dto.CreateBillRequest request, Authentication authentication) {
        return billingService.createBill(request, currentUser(authentication));
    }

    @PostMapping("/invoices/{id}/payments")
    public Object payment(@PathVariable Long id, @Valid @RequestBody PaymentRequest request, Authentication authentication) {
        return billingService.recordPayment(id, request, currentUser(authentication));
    }

    @GetMapping(value = "/receipts/{id}", produces = MediaType.TEXT_HTML_VALUE)
    public String receipt(@PathVariable Long id) { return billingService.receipt(id); }

    @GetMapping("/sales")
    public Object sales() { return billingService.sales(); }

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

    @GetMapping("/sales/{id}")
    public Object sale(@PathVariable Long id) { return billingService.sale(id); }

    private User currentUser(Authentication authentication) {
        return userService.getUserByUsername(authentication.getName());
    }
}