package com.pharmacy.management.billing;

import com.pharmacy.management.controller.CustomerPageController;
import com.pharmacy.management.dto.*;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.CustomerPurchaseService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.ui.ExtendedModelMap;
import org.springframework.web.servlet.mvc.support.RedirectAttributesModelMap;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class CheckoutPaymentWorkflowTest {

    @Autowired
    private CustomerPurchaseService purchaseService;

    @Autowired
    private CustomerPageController customerPageController;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private ReceiptRepository receiptRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User customerA;
    private User customerB;
    private Medicine medicine1;
    private Medicine medicine2;

    @BeforeEach
    void setUp() {
        Role custRole = roleRepository.findByName(Role.RoleName.CUSTOMER).orElseThrow();

        customerA = userRepository.save(User.builder()
                .username("checkout_cust_a_" + System.currentTimeMillis())
                .email("cust_a_" + System.currentTimeMillis() + "@pharmacy.local")
                .fullName("Alice Customer")
                .password(passwordEncoder.encode("Password@123"))
                .role(custRole)
                .active(true)
                .build());

        customerB = userRepository.save(User.builder()
                .username("checkout_cust_b_" + System.currentTimeMillis())
                .email("cust_b_" + System.currentTimeMillis() + "@pharmacy.local")
                .fullName("Bob Customer")
                .password(passwordEncoder.encode("Password@123"))
                .role(custRole)
                .active(true)
                .build());

        medicine1 = medicineRepository.save(Medicine.builder()
                .name("Amoxicillin 500mg")
                .sku("SKU-AMOX-" + System.currentTimeMillis())
                .unitPrice(new BigDecimal("12.50"))
                .stockQuantity(100)
                .minimumStock(10)
                .active(true)
                .build());

        medicine2 = medicineRepository.save(Medicine.builder()
                .name("Paracetamol 500mg")
                .sku("SKU-PARA-" + System.currentTimeMillis())
                .unitPrice(new BigDecimal("5.00"))
                .stockQuantity(100)
                .minimumStock(10)
                .active(true)
                .build());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private Authentication authFor(User user) {
        var auth = new UsernamePasswordAuthenticationToken(
                user.getUsername(),
                null,
                List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER"))
        );
        SecurityContextHolder.getContext().setAuthentication(auth);
        return auth;
    }

    @Test
    @DisplayName("Checkout creates Order & Invoice with DB totals and keeps cart intact until payment")
    void testCheckoutWorkflowKeepsCartIntact() {
        purchaseService.addItem(customerA, new CartItemRequest(medicine1.getId(), 2));
        purchaseService.addItem(customerA, new CartItemRequest(medicine2.getId(), 4));

        var orderResult = purchaseService.checkout(customerA, new CheckoutRequest(Payment.Method.CARD, null));
        assertNotNull(orderResult.orderId());
        assertNotNull(orderResult.invoiceId());

        BigDecimal expectedTotal = new BigDecimal("12.50").multiply(new BigDecimal(2))
                .add(new BigDecimal("5.00").multiply(new BigDecimal(4)))
                .setScale(2, RoundingMode.HALF_UP);
        assertEquals(expectedTotal, orderResult.total());

        Order order = orderRepository.findByIdWithItems(orderResult.orderId()).orElseThrow();
        assertEquals(Order.Status.PENDING, order.getStatus());
        assertEquals(2, order.getItems().size());
        assertTrue(order.isStockReserved());

        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();
        assertEquals(Invoice.Status.ISSUED, invoice.getStatus());
        assertEquals(expectedTotal, invoice.getTotal());

        CartDto cartAfterCheckout = purchaseService.viewCart(customerA);
        assertEquals(2, cartAfterCheckout.items().size(), "Cart must NOT be cleared before payment succeeds");
    }

    @Test
    @DisplayName("Card Payment marks Order CONFIRMED, Invoice PAID, records Payment and clears only completed cart")
    void testCardPaymentWorkflow() {
        purchaseService.addItem(customerA, new CartItemRequest(medicine1.getId(), 3));
        var orderResult = purchaseService.checkout(customerA, new CheckoutRequest(Payment.Method.CARD, null));

        CardPaymentRequest cardReq = new CardPaymentRequest(
                orderResult.orderId(),
                null,
                "Alice Customer",
                "4532123456784521",
                "12",
                "2028",
                "123",
                false
        );

        PaymentResponseDto response = purchaseService.processCardPayment(customerA, cardReq);
        assertEquals("PAID", response.status());
        assertEquals("CARD", response.paymentMethod());
        assertTrue(response.transactionReference().startsWith("PAY-"));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        assertEquals(Order.Status.CONFIRMED, order.getStatus(), "Order status must advance to CONFIRMED");

        Invoice invoice = invoiceRepository.findByOrderId(orderResult.orderId()).orElseThrow();
        assertEquals(Invoice.Status.PAID, invoice.getStatus());
        assertEquals(invoice.getTotal(), invoice.getAmountPaid());

        Receipt receipt = receiptRepository.findByOrderId(orderResult.orderId()).orElseThrow();
        assertEquals(String.format("REC-%04d", order.getId()), receipt.getReceiptNumber());
        assertEquals(invoice.getId(), receipt.getInvoice().getId());
        assertEquals(customerA.getId(), receipt.getCustomer().getId());
        assertEquals(Payment.Method.CARD, receipt.getPaymentMethod());
        assertEquals(Payment.Status.PAID, receipt.getPaymentStatus());
        assertEquals(invoice.getTotal(), receipt.getAmount());

        CartDto cart = purchaseService.viewCart(customerA);
        assertTrue(cart.items().isEmpty(), "Cart items for the completed order must be cleared");
    }

    @Test
    @DisplayName("Cash Payment marks Order PROCESSING, Invoice ISSUED, saves CASH payment PENDING at counter and clears cart")
    void testCashPaymentWorkflow() {
        purchaseService.addItem(customerA, new CartItemRequest(medicine2.getId(), 5));
        var orderResult = purchaseService.checkout(customerA, new CheckoutRequest(Payment.Method.CASH, null));

        PaymentResponseDto response = purchaseService.processCashPayment(customerA, orderResult.orderId());
        assertEquals("PENDING", response.status());
        assertEquals("CASH", response.paymentMethod());
        assertTrue(response.transactionReference().startsWith("CASH-"));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        assertEquals(Order.Status.PROCESSING, order.getStatus());

        Invoice invoice = invoiceRepository.findByOrderId(orderResult.orderId()).orElseThrow();
        assertEquals(Invoice.Status.ISSUED, invoice.getStatus());

        Receipt receipt = receiptRepository.findByOrderId(orderResult.orderId()).orElseThrow();
        assertEquals(String.format("REC-%04d", order.getId()), receipt.getReceiptNumber());
        assertEquals(Payment.Method.CASH, receipt.getPaymentMethod());
        assertEquals(Payment.Status.PENDING, receipt.getPaymentStatus());

        CartDto cart = purchaseService.viewCart(customerA);
        assertTrue(cart.items().isEmpty());
    }

    @Test
    @DisplayName("PayPal payment is rejected as only CASH and CARD are supported")
    void testPaypalPaymentRejected() {
        purchaseService.addItem(customerA, new CartItemRequest(medicine1.getId(), 2));
        assertThrows(ValidationException.class, () -> {
            purchaseService.checkout(customerA, new CheckoutRequest(Payment.Method.PAYPAL, null));
        });
    }

    @Test
    @DisplayName("Failed card payment rejects, keeps Order PENDING, Invoice ISSUED, and leaves cart intact")
    void testFailedPaymentKeepsDataIntact() {
        purchaseService.addItem(customerA, new CartItemRequest(medicine1.getId(), 1));
        var orderResult = purchaseService.checkout(customerA, new CheckoutRequest(Payment.Method.CARD, null));

        CardPaymentRequest invalidCardReq = new CardPaymentRequest(
                orderResult.orderId(),
                null,
                "Alice Customer",
                "4532123456784521",
                "01",
                "2020", // Expired year
                "123",
                false
        );

        assertThrows(ValidationException.class, () ->
                purchaseService.processCardPayment(customerA, invalidCardReq));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        assertEquals(Order.Status.PENDING, order.getStatus());

        Invoice invoice = invoiceRepository.findByOrderId(orderResult.orderId()).orElseThrow();
        assertEquals(Invoice.Status.ISSUED, invoice.getStatus());

        assertFalse(receiptRepository.existsByOrderId(orderResult.orderId()), "No receipt must be generated for failed payment");

        CartDto cart = purchaseService.viewCart(customerA);
        assertEquals(1, cart.items().size(), "Cart must remain intact after failed payment");
    }

    @Test
    @DisplayName("Duplicate payment attempts on already paid order are rejected")
    void testDuplicatePaymentRejected() {
        purchaseService.addItem(customerA, new CartItemRequest(medicine1.getId(), 1));
        var orderResult = purchaseService.checkout(customerA, new CheckoutRequest(Payment.Method.CASH, null));

        purchaseService.processCashPayment(customerA, orderResult.orderId());

        assertThrows(ValidationException.class, () ->
                purchaseService.processCashPayment(customerA, orderResult.orderId()));
    }

    @Test
    @DisplayName("Customer B cannot view or pay for Customer A's order")
    void testCrossCustomerSecurity() {
        purchaseService.addItem(customerA, new CartItemRequest(medicine1.getId(), 2));
        var orderResult = purchaseService.checkout(customerA, new CheckoutRequest(Payment.Method.CASH, null));

        assertThrows(ValidationException.class, () ->
                purchaseService.processCashPayment(customerB, orderResult.orderId()));
    }

    @Test
    @DisplayName("Payment page controller renders order with eagerly loaded items and medicines")
    void testPaymentPageControllerEagerLoading() {
        purchaseService.addItem(customerA, new CartItemRequest(medicine1.getId(), 2));
        var orderResult = purchaseService.checkout(customerA, new CheckoutRequest(Payment.Method.CARD, null));

        ExtendedModelMap model = new ExtendedModelMap();
        RedirectAttributesModelMap redirectAttributes = new RedirectAttributesModelMap();

        String view = customerPageController.payment(orderResult.orderId(), "CARD", authFor(customerA), model, redirectAttributes);
        assertEquals("customer/payment", view);

        Order orderInModel = (Order) model.get("order");
        assertNotNull(orderInModel);
        assertEquals(1, orderInModel.getItems().size());
        assertEquals("Amoxicillin 500mg", orderInModel.getItems().get(0).getMedicine().getName());
        assertEquals(new BigDecimal("12.50"), orderInModel.getItems().get(0).getMedicine().getUnitPrice());

        Invoice invoiceInModel = (Invoice) model.get("invoice");
        assertNotNull(invoiceInModel);
        assertEquals(new BigDecimal("25.00"), invoiceInModel.getTotal());
    }

    @Test
    @DisplayName("Payment page controller safely redirects or loads pending order when orderId is null")
    void testPaymentPageControllerNullOrderId() {
        purchaseService.addItem(customerA, new CartItemRequest(medicine1.getId(), 1));
        var orderResult = purchaseService.checkout(customerA, new CheckoutRequest(Payment.Method.CARD, null));

        ExtendedModelMap model = new ExtendedModelMap();
        RedirectAttributesModelMap redirectAttributes = new RedirectAttributesModelMap();

        String view = customerPageController.payment(null, "CARD", authFor(customerA), model, redirectAttributes);
        assertTrue(view.startsWith("redirect:/customer/payment?orderId=" + orderResult.orderId()),
                "Should redirect to the pending order when orderId is null");
    }

    @Test
    @DisplayName("Remove cart item completely removes item from cart and recalculates total")
    void testRemoveCartItem() {
        var cartDto = purchaseService.addItem(customerA, new CartItemRequest(medicine1.getId(), 2));
        purchaseService.addItem(customerA, new CartItemRequest(medicine2.getId(), 3));
        
        var currentCart = purchaseService.viewCart(customerA);
        assertEquals(2, currentCart.items().size());
        Long item1Id = currentCart.items().stream()
                .filter(i -> i.medicineId().equals(medicine1.getId()))
                .findFirst().orElseThrow().id();

        var updatedCart = purchaseService.removeItem(customerA, item1Id);
        assertEquals(1, updatedCart.items().size(), "Cart should only have 1 item left after removal");
        assertEquals(medicine2.getId(), updatedCart.items().get(0).medicineId());
        
        var refreshedCart = purchaseService.viewCart(customerA);
        assertEquals(1, refreshedCart.items().size(), "Cart fetched again should still only have 1 item");
    }
}
