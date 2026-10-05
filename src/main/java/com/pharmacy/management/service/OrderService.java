package com.pharmacy.management.service;

import com.pharmacy.management.dto.OrderItemRequest;
import com.pharmacy.management.dto.OrderRequest;
import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.entity.Order;
import com.pharmacy.management.entity.OrderItem;
import com.pharmacy.management.entity.Prescription;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.exception.ResourceNotFoundException;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orderRepository;
    private final UserService userService;
    private final InventoryService inventoryService;
    private final PrescriptionService prescriptionService;
    private final ActivityLogService activityLogService;

    public List<Order> search(Order.Status status, String query) {
        List<Order> orders = status == null ? orderRepository.findAllByOrderByCreatedAtDesc()
                : orderRepository.findByStatusOrderByCreatedAtDesc(status);
        if (query == null || query.isBlank()) return orders;
        String needle = query.toLowerCase();
        return orders.stream().filter(order -> order.getId().toString().contains(needle)
                || order.getCustomer().getUsername().toLowerCase().contains(needle)
            || (order.getCustomer().getFullName() != null && order.getCustomer().getFullName().toLowerCase().contains(needle))
            || (order.getCustomer().getPhone() != null && order.getCustomer().getPhone().toLowerCase().contains(needle)))
                .toList();
    }

    public List<Order> searchStaff(Order.Status status, String query, LocalDate fromDate, LocalDate toDate) {
        return searchStaff(status, null, query, fromDate, toDate);
    }

    public List<Order> searchStaff(Order.Status status, String orderType, String query, LocalDate fromDate, LocalDate toDate) {
        String normalizedQuery = query == null || query.isBlank() ? null : query.trim();
        Long orderId = null;
        String customerQuery = normalizedQuery;
        if (normalizedQuery != null && normalizedQuery.matches("(?i)#?ORD-?\\d+")) {
            String digits = normalizedQuery.replaceAll("(?i)#?ORD-?", "");
            orderId = Long.valueOf(digits);
            customerQuery = null;
        } else if (normalizedQuery != null && normalizedQuery.matches("\\d+")) {
            orderId = Long.valueOf(normalizedQuery);
            customerQuery = null;
        }
        LocalDateTime from = fromDate == null ? null : fromDate.atStartOfDay();
        LocalDateTime to = toDate == null ? null : toDate.plusDays(1).atStartOfDay();
        return orderRepository.searchStaff(orderId, customerQuery, status, orderType, from, to);
    }

    public List<Order> findForCustomer(User customer) {
        return orderRepository.findByCustomerOrderByCreatedAtDesc(customer);
    }

    public Order getForCustomer(Long id, User customer) {
        Order order = get(id);
        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new ResourceNotFoundException("Order not found: " + id);
        }
        return order;
    }

    @Transactional(readOnly = true)
    public Order getOrderWithItemsForCustomer(Long id, User customer) {
        Order order = orderRepository.findByIdWithItems(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));
        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new ResourceNotFoundException("Order not found: " + id);
        }
        return order;
    }

    @Transactional
    public Order create(OrderRequest request) {
        User customer = userService.getUserById(request.customerId());
        Prescription prescription = request.prescriptionId() == null ? null : prescriptionService.get(request.prescriptionId());
        if (prescription != null && !prescription.getPatient().getId().equals(customer.getId())) {
            throw new ValidationException("Prescription does not belong to the selected customer.");
        }
        Order order = Order.builder().customer(customer).prescription(prescription).notes(request.notes()).build();
        for (OrderItemRequest itemRequest : request.items()) {
            Medicine medicine = inventoryService.getMedicine(itemRequest.medicineId());
            if (!medicine.isActive()) throw new ValidationException("Medicine is inactive: " + medicine.getName());
            order.addItem(OrderItem.builder()
                    .medicine(medicine)
                    .medicineName(medicine.getName())
                    .quantity(itemRequest.quantity())
                    .unitPrice(medicine.getUnitPrice())
                    .subtotal(medicine.getUnitPrice().multiply(java.math.BigDecimal.valueOf(itemRequest.quantity())))
                    .build());
        }
        return orderRepository.save(order);
    }

    @Transactional
    public Order updateStatus(Long id, Order.Status status) {
        Order order = get(id);
        if (order.getStatus() == Order.Status.DISPENSED || order.getStatus() == Order.Status.COMPLETED || order.getStatus() == Order.Status.CANCELLED) {
            throw new ValidationException("A completed or cancelled order cannot change status.");
        }
        if (status == Order.Status.DISPENSED || status == Order.Status.COMPLETED) {
            if (!order.isStockReserved()) {
                for (OrderItem item : order.getItems()) {
                    inventoryService.deductStock(item.getMedicine().getId(), item.getQuantity(), null, "Order #" + id + " completed");
                }
                order.setStockReserved(true);
            }
            order.setDispensedAt(LocalDateTime.now());
        }
        order.setStatus(status);
        return orderRepository.save(order);
    }

    @Transactional
    public Order cancel(Long id) {
        Order order = get(id);
        if (order.getStatus() == Order.Status.DISPENSED) throw new ValidationException("A dispensed order cannot be cancelled.");
        if (order.isStockReserved()) {
            for (OrderItem item : order.getItems()) {
                inventoryService.restoreStock(item.getMedicine().getId(), item.getQuantity(), null, "Order #" + id + " cancelled");
            }
            order.setStockReserved(false);
        }
        order.setStatus(Order.Status.CANCELLED);
        return orderRepository.save(order);
    }

    @Transactional
    public Order cancelForCustomer(Long id, User customer) {
        Order order = getForCustomer(id, customer);
        if (order.getStatus() != Order.Status.PENDING
                && order.getStatus() != Order.Status.CONFIRMED
                && order.getStatus() != Order.Status.READY) {
            throw new ValidationException("This order is no longer eligible for cancellation.");
        }
        if (order.isStockReserved()) {
            for (OrderItem item : order.getItems()) {
                inventoryService.restoreStock(item.getMedicine().getId(), item.getQuantity(), customer, "Customer cancelled order #" + id);
            }
            order.setStockReserved(false);
        }
        order.setStatus(Order.Status.CANCELLED);
        return orderRepository.save(order);
    }

    @Transactional
    public Order dispense(Long id, User pharmacist) {
        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));
        if (order.getStatus() == Order.Status.DISPENSED || order.getStatus() == Order.Status.COMPLETED) {
            throw new ValidationException("Order has already been dispensed.");
        }
        if (order.getStatus() == Order.Status.CANCELLED) throw new ValidationException("Cancelled orders cannot be dispensed.");
        boolean prescriptionRequired = order.getItems().stream()
                .anyMatch(item -> item.getMedicine().isPrescriptionRequired());
        if (prescriptionRequired && (order.getPrescription() == null
                || order.getPrescription().getStatus() != Prescription.Status.VERIFIED)) {
            throw new ValidationException("Prescription verification is required before dispensing this order.");
        }
        if (!order.isStockReserved()) {
            for (OrderItem item : order.getItems()) {
                Medicine medicine = item.getMedicine();
                if (!medicine.isActive()) throw new ValidationException("Medicine is inactive: " + medicine.getName());
                if (medicine.getExpiryDate() != null && medicine.getExpiryDate().isBefore(LocalDate.now())) {
                    throw new ValidationException("Expired medicine cannot be dispensed: " + medicine.getName());
                }
                inventoryService.deductStock(medicine.getId(), item.getQuantity(), pharmacist, "Order #" + id);
            }
            order.setStockReserved(true);
        }
        order.setStatus(Order.Status.DISPENSED);
        order.setDispensedAt(LocalDateTime.now());
        activityLogService.log(pharmacist, "ORDER_DISPENSED", "Dispensed order #" + id);
        return orderRepository.save(order);
    }

    public Order get(Long id) {
        return orderRepository.findByIdWithItems(id)
                .or(() -> orderRepository.findById(id))
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));
    }
}
