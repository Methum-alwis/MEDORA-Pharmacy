package com.pharmacy.management.security;

import com.pharmacy.management.dto.AddCardRequest;
import com.pharmacy.management.dto.CardPaymentRequest;
import com.pharmacy.management.dto.CheckoutRequest;
import com.pharmacy.management.dto.PaymentResponseDto;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.exception.ResourceNotFoundException;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.BillingService;
import com.pharmacy.management.service.CustomerPurchaseService;
import com.pharmacy.management.service.SavedCardService;
import com.pharmacy.management.util.CardValidationUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class SavedCardSecurityTest {

    @Autowired
    private SavedCardService savedCardService;

    @Autowired
    private CustomerPurchaseService purchaseService;

    @Autowired
    private BillingService billingService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private SavedCardRepository savedCardRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User customerA;
    private User customerB;
    private Medicine testMedicine;

    @BeforeEach
    void setUp() {
        Role custRole = roleRepository.findByName(Role.RoleName.CUSTOMER).orElseThrow();

        customerA = userRepository.save(User.builder()
                .username("card_customer_a")
                .email("card_a@pharmacy.local")
                .password(passwordEncoder.encode("Secret123"))
                .role(custRole)
                .active(true)
                .build());

        customerB = userRepository.save(User.builder()
                .username("card_customer_b")
                .email("card_b@pharmacy.local")
                .password(passwordEncoder.encode("Secret123"))
                .role(custRole)
                .active(true)
                .build());

        testMedicine = medicineRepository.save(Medicine.builder()
                .name("Test Card Med")
                .sku("CARD-MED-001")
                .unitPrice(new BigDecimal("25.00"))
                .stockQuantity(100)
                .minimumStock(5)
                .active(true)
                .build());
    }

    @Test
    @DisplayName("Customer A cannot access Customer B's saved card")
    void testCustomerCardIsolation() {
        var cardResponse = savedCardService.addCard(customerB, new AddCardRequest(
                "Customer B", "4532123456784521", "08", "2029", "123", true, true
        ));

        assertThrows(ResourceNotFoundException.class, () ->
                savedCardService.getSavedCardEntity(cardResponse.id(), customerA));

        assertThrows(ResourceNotFoundException.class, () ->
                savedCardService.removeCard(cardResponse.id(), customerA));
    }

    @Test
    @DisplayName("Full card PAN and CVV are never stored in SavedCard entity")
    void testNoSensitiveCardDetailsStored() {
        var cardResponse = savedCardService.addCard(customerA, new AddCardRequest(
                "Methum Alwis", "4532123456784521", "08", "2029", "999", true, true
        ));

        SavedCard entity = savedCardRepository.findById(cardResponse.id()).orElseThrow();
        assertEquals("4521", entity.getLast4());
        assertEquals(SavedCard.Brand.VISA, entity.getCardBrand());
        assertTrue(entity.getProviderToken().startsWith("TOKEN-"));
        assertFalse(entity.toString().contains("4532123456784521"));
        assertFalse(entity.toString().contains("999"));
    }

    @Test
    @DisplayName("Expired card and invalid Luhn numbers are rejected")
    void testCardValidationRules() {
        assertThrows(ValidationException.class, () ->
                CardValidationUtil.validateCardDetails("Test User", "4532123456784521", "01", "2020", "123"));

        assertThrows(ValidationException.class, () ->
                CardValidationUtil.validateCardDetails("Test User", "1234567890123456", "08", "2029", "123"));
    }

    @Test
    @DisplayName("Card payment completes order authorization, marks invoice PAID, and generates receipt with VISA **** 4521")
    void testCardPaymentWorkflow() {
        purchaseService.addItem(customerA, new com.pharmacy.management.dto.CartItemRequest(testMedicine.getId(), 2));
        var orderResult = purchaseService.checkout(customerA, new CheckoutRequest(Payment.Method.CARD, null));

        CardPaymentRequest payReq = new CardPaymentRequest(
                orderResult.orderId(),
                null,
                "Methum Alwis",
                "4532123456784521",
                "08",
                "2029",
                "456",
                true
        );

        PaymentResponseDto response = purchaseService.processCardPayment(customerA, payReq);
        assertEquals("PAID", response.status());
        assertEquals("CARD", response.paymentMethod());
        assertEquals("4521", response.cardLast4());
        assertTrue(response.transactionReference().startsWith("PAY-"));

        String receiptHtml = billingService.receipt(orderResult.invoiceId());
        assertTrue(receiptHtml.contains("VISA **** 4521") || receiptHtml.contains("**** 4521"));
        assertTrue(receiptHtml.contains(response.transactionReference()));
    }
}
