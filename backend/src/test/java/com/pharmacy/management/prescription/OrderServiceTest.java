package com.pharmacy.management.prescription;

import com.pharmacy.management.dto.OrderItemRequest;
import com.pharmacy.management.dto.OrderRequest;
import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.entity.Order;
import com.pharmacy.management.entity.OrderItem;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.OrderRepository;
import com.pharmacy.management.service.ActivityLogService;
import com.pharmacy.management.service.InventoryService;
import com.pharmacy.management.service.OrderService;
import com.pharmacy.management.service.PrescriptionService;
import com.pharmacy.management.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private UserService userService;
    @Mock
    private InventoryService inventoryService;
    @Mock
    private PrescriptionService prescriptionService;
    @Mock
    private ActivityLogService activityLogService;

    @InjectMocks
    private OrderService orderService;

    private User customer;
    private User pharmacist;
    private Medicine medicine;
    private Order testOrder;

    @BeforeEach
    void setUp() {
        customer = User.builder().id(1L).username("john_doe").fullName("John Doe")
            .email("john@example.com").phone("0771234567").build();
        pharmacist = User.builder().id(2L).username("pharma_jane").fullName("Jane Pharmacist").build();
        medicine = Medicine.builder()
                .id(10L)
                .name("Paracetamol 500mg")
                .sku("PARA-500")
                .stockQuantity(100)
                .unitPrice(new BigDecimal("5.00"))
                .active(true)
                .build();

        OrderItem item = OrderItem.builder().id(100L).medicine(medicine).quantity(5).build();
        List<OrderItem> items = new ArrayList<>();
        items.add(item);

        testOrder = Order.builder()
                .id(50L)
                .customer(customer)
                .status(Order.Status.PENDING)
                .items(items)
                .build();
    }

    @Test
    @DisplayName("Should create an order with valid customer and active medicine")
    void create_validRequest_createsOrder() {
        when(userService.getUserById(1L)).thenReturn(customer);
        when(inventoryService.getMedicine(10L)).thenReturn(medicine);
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderRequest request = new OrderRequest(1L, null, "Urgent delivery", List.of(new OrderItemRequest(10L, 5)));
        Order created = orderService.create(request);

        assertThat(created.getCustomer()).isEqualTo(customer);
        assertThat(created.getItems()).hasSize(1);
        assertThat(created.getItems().get(0).getQuantity()).isEqualTo(5);
        verify(orderRepository).save(any(Order.class));
    }

    @Test
    @DisplayName("Should reject order creation with inactive medicine")
    void create_inactiveMedicine_throwsValidationException() {
        medicine.setActive(false);
        when(userService.getUserById(1L)).thenReturn(customer);
        when(inventoryService.getMedicine(10L)).thenReturn(medicine);

        OrderRequest request = new OrderRequest(1L, null, "Note", List.of(new OrderItemRequest(10L, 5)));

        assertThatThrownBy(() -> orderService.create(request))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("Medicine is inactive");
    }

    @Test
    @DisplayName("Should update status to CONFIRMED or READY")
    void updateStatus_validTransition_updatesStatus() {
        when(orderRepository.findById(50L)).thenReturn(Optional.of(testOrder));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        Order updated = orderService.updateStatus(50L, Order.Status.CONFIRMED);

        assertThat(updated.getStatus()).isEqualTo(Order.Status.CONFIRMED);
    }

    @Test
    @DisplayName("Should dispense order, deduct stock, and log activity")
    void dispense_validOrder_deductsStockAndSetsStatus() {
        when(orderRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(testOrder));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        Order dispensed = orderService.dispense(50L, pharmacist);

        assertThat(dispensed.getStatus()).isEqualTo(Order.Status.DISPENSED);
        assertThat(dispensed.getDispensedAt()).isNotNull();
        verify(inventoryService).deductStock(10L, 5, pharmacist, "Order #50");
        verify(activityLogService).log(eq(pharmacist), eq("ORDER_DISPENSED"), anyString());
    }

    @Test
    @DisplayName("Should reject dispensing an expired medicine")
    void dispense_expiredMedicine_throwsValidationException() {
        medicine.setExpiryDate(LocalDate.now().minusDays(1));
        when(orderRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(testOrder));

        assertThatThrownBy(() -> orderService.dispense(50L, pharmacist))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("Expired medicine cannot be dispensed");

        verifyNoInteractions(inventoryService);
    }

    @Test
    @DisplayName("Should reject dispensing an already dispensed order")
    void dispense_alreadyDispensed_throwsValidationException() {
        testOrder.setStatus(Order.Status.DISPENSED);
        when(orderRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(testOrder));

        assertThatThrownBy(() -> orderService.dispense(50L, pharmacist))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("Order has already been dispensed");
    }

    @Test
    @DisplayName("Should cancel order when in PENDING or CONFIRMED state")
    void cancel_pendingOrder_setsStatusToCancelled() {
        when(orderRepository.findById(50L)).thenReturn(Optional.of(testOrder));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        Order cancelled = orderService.cancel(50L);

        assertThat(cancelled.getStatus()).isEqualTo(Order.Status.CANCELLED);
    }

    @Test
    @DisplayName("Should find staff orders by customer contact number")
    void search_phoneNumber_returnsMatchingOrder() {
        when(orderRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(testOrder));

        List<Order> results = orderService.search(null, "0771234567");

        assertThat(results).containsExactly(testOrder);
    }

    @Test
    @DisplayName("Should search staff orders by formatted order ID in the database")
    void searchStaff_formattedOrderId_usesRepositoryFilter() {
        when(orderRepository.searchStaff(50L, null, null, null, null, null)).thenReturn(List.of(testOrder));

        List<Order> results = orderService.searchStaff(null, "ORD-0050", null, null);

        assertThat(results).containsExactly(testOrder);
        verify(orderRepository).searchStaff(50L, null, null, null, null, null);
    }

    @Test
    @DisplayName("Should search staff orders by customer email through the database")
    void searchStaff_customerEmail_usesRepositoryFilter() {
        when(orderRepository.searchStaff(null, "john@example.com", null, null, null, null)).thenReturn(List.of(testOrder));

        List<Order> results = orderService.searchStaff(null, "john@example.com", null, null);

        assertThat(results).containsExactly(testOrder);
        verify(orderRepository).searchStaff(null, "john@example.com", null, null, null, null);
    }
}
