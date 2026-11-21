package com.pharmacy.management.controller;

import com.pharmacy.management.dto.OrderRequest;
import com.pharmacy.management.dto.OrderStatusRequest;
import com.pharmacy.management.dto.OrderSummaryDto;
import com.pharmacy.management.entity.Invoice;
import com.pharmacy.management.entity.Order;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.repository.InvoiceRepository;
import com.pharmacy.management.service.OrderService;
import com.pharmacy.management.service.UserService;
import com.pharmacy.management.service.ActivityLogService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService orderService;
    private final UserService userService;
    private final ActivityLogService activityLogService;
    private final InvoiceRepository invoiceRepository;

    @GetMapping
    @PreAuthorize("hasAnyRole('PHARMACIST', 'CASHIER', 'ADMIN')")
    public List<Order> list(@RequestParam(required = false) Order.Status status,
                            @RequestParam(required = false) String orderType,
                            @RequestParam(required = false) String query,
                            @RequestParam(required = false) LocalDate fromDate,
                            @RequestParam(required = false) LocalDate toDate,
                            Authentication authentication) {
        User staff = userService.getUserByUsername(authentication.getName());
        activityLogService.log(staff, "ORDER_SEARCHED", "Staff searched customer orders");
        return orderService.searchStaff(status, orderType, query, fromDate, toDate);
    }

    /**
     * Enriched order list for Admin/Cashier orders table.
     * Returns both prescription and normal orders with payment status from Invoice.
     */
    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('PHARMACIST', 'CASHIER', 'ADMIN')")
    public List<OrderSummaryDto> summary(@RequestParam(required = false) Order.Status status,
                                         @RequestParam(required = false) String orderType,
                                         @RequestParam(required = false) String query,
                                         @RequestParam(required = false) LocalDate fromDate,
                                         @RequestParam(required = false) LocalDate toDate,
                                         Authentication authentication) {
        User staff = userService.getUserByUsername(authentication.getName());
        activityLogService.log(staff, "ORDER_SEARCHED", "Staff viewed order summary");
        List<Order> orders = orderService.searchStaff(status, orderType, query, fromDate, toDate);
        // Batch-load invoices to avoid N+1
        List<Long> orderIds = orders.stream().map(Order::getId).toList();
        Map<Long, Invoice> invoiceByOrderId = invoiceRepository.findAll().stream()
                .filter(inv -> inv.getOrder() != null && orderIds.contains(inv.getOrder().getId()))
                .collect(Collectors.toMap(inv -> inv.getOrder().getId(), inv -> inv, (a, b) -> a));
        return orders.stream()
                .map(o -> OrderSummaryDto.from(o, invoiceByOrderId.get(o.getId())))
                .toList();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('PHARMACIST', 'CASHIER', 'ADMIN')")
    public Order details(@PathVariable Long id, Authentication authentication) {
        User staff = userService.getUserByUsername(authentication.getName());
        activityLogService.log(staff, "ORDER_VIEWED", "Staff viewed order #" + id);
        return orderService.get(id);
    }

    /** Single order detail as enriched DTO (used by the order details page). */
    @GetMapping("/{id}/summary")
    @PreAuthorize("hasAnyRole('PHARMACIST', 'CASHIER', 'ADMIN')")
    public OrderSummaryDto detailSummary(@PathVariable Long id, Authentication authentication) {
        User staff = userService.getUserByUsername(authentication.getName());
        activityLogService.log(staff, "ORDER_VIEWED", "Staff viewed order detail #" + id);
        Order order = orderService.get(id);
        Invoice invoice = invoiceRepository.findByOrderId(id).orElse(null);
        return OrderSummaryDto.from(order, invoice);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('CASHIER', 'ADMIN')")
    public ResponseEntity<Order> create(@Valid @RequestBody OrderRequest request) {
        return ResponseEntity.ok(orderService.create(request));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('PHARMACIST', 'CASHIER', 'ADMIN')")
    public Order updateStatus(@PathVariable Long id, @Valid @RequestBody OrderStatusRequest request) {
        return orderService.updateStatus(id, request.status());
    }

    @PutMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('CASHIER', 'ADMIN')")
    public Order cancel(@PathVariable Long id) {
        return orderService.cancel(id);
    }

    @PostMapping("/{id}/dispense")
    @PreAuthorize("hasAnyRole('PHARMACIST', 'ADMIN')")
    public Order dispense(@PathVariable Long id, Authentication authentication) {
        User pharmacist = userService.getUserByUsername(authentication.getName());
        return orderService.dispense(id, pharmacist);
    }
}
