package com.pharmacy.management.controller;

import com.pharmacy.management.dto.CustomerOrderDto;
import com.pharmacy.management.dto.CustomerPrescriptionDto;
import com.pharmacy.management.dto.CartDto;
import com.pharmacy.management.dto.CartItemRequest;
import com.pharmacy.management.dto.CheckoutRequest;
import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.entity.Order;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.entity.Category;
import com.pharmacy.management.entity.Invoice;
import com.pharmacy.management.service.InventoryService;
import com.pharmacy.management.service.OrderService;
import com.pharmacy.management.service.PrescriptionService;
import com.pharmacy.management.service.UserService;
import com.pharmacy.management.service.CustomerPurchaseService;
import com.pharmacy.management.service.payment.PayHereService;
import com.pharmacy.management.service.BillingService;
import com.pharmacy.management.repository.InvoiceRepository;
import com.pharmacy.management.dto.PayHerePaymentParamsDto;
import com.pharmacy.management.dto.PaymentStatusResponseDto;
import com.pharmacy.management.exception.ResourceNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/api/customer")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class CustomerApiController {
    private final UserService userService;
    private final OrderService orderService;
    private final PrescriptionService prescriptionService;
    private final CustomerPurchaseService purchaseService;
    private final BillingService billingService;
    private final InventoryService inventoryService;
    private final InvoiceRepository invoiceRepository;
    private final PayHereService payHereService;

    // ── Medicine catalogue (authenticated customer) ─────────────────────────

    @GetMapping("/medicines")
    public List<Medicine> medicines(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) Long category,
            @RequestParam(required = false, defaultValue = "name") String sort) {
        List<Medicine> result = inventoryService.findActiveByQueryAndCategory(query, category);
        return switch (sort) {
            case "price_asc"    -> result.stream().sorted(Comparator.comparing(Medicine::getUnitPrice)).toList();
            case "price_desc"   -> result.stream().sorted(Comparator.comparing(Medicine::getUnitPrice).reversed()).toList();
            case "name_desc"    -> result.stream().sorted(Comparator.comparing(Medicine::getName, String.CASE_INSENSITIVE_ORDER).reversed()).toList();
            case "availability" -> result.stream().sorted(Comparator.comparing(Medicine::getStockQuantity).reversed()
                    .thenComparing(Medicine::getName, String.CASE_INSENSITIVE_ORDER)).toList();
            default             -> result.stream().sorted(Comparator.comparing(Medicine::getName, String.CASE_INSENSITIVE_ORDER)).toList();
        };
    }

    @GetMapping("/medicines/{id}")
    public Medicine medicine(@PathVariable Long id) {
        return inventoryService.getActiveMedicine(id);
    }

    @GetMapping("/categories")
    public List<Category> categories() {
        return inventoryService.getCategories();
    }

    @GetMapping("/cart")
    public CartDto cart(Authentication authentication) { return purchaseService.viewCart(currentUser(authentication)); }

    @PostMapping("/cart/items")
    public CartDto addCartItem(@Valid @RequestBody CartItemRequest request, Authentication authentication) {
        return purchaseService.addItem(currentUser(authentication), request);
    }

    @PutMapping("/cart/items/{id}")
    public CartDto updateCartItem(@PathVariable Long id, @RequestParam int quantity, Authentication authentication) {
        return purchaseService.updateItem(currentUser(authentication), id, quantity);
    }

    @DeleteMapping("/cart/items/{id}")
    public CartDto removeCartItem(@PathVariable Long id, Authentication authentication) {
        return purchaseService.removeItem(currentUser(authentication), id);
    }

    @PostMapping("/checkout")
    public CustomerPurchaseService.CustomerOrderResult checkout(@Valid @RequestBody CheckoutRequest request, Authentication authentication) {
        return purchaseService.checkout(currentUser(authentication), request);
    }

    @PostMapping("/payment/card")
    public com.pharmacy.management.dto.PaymentResponseDto processCardPayment(@Valid @RequestBody com.pharmacy.management.dto.CardPaymentRequest request, Authentication authentication) {
        return purchaseService.processCardPayment(currentUser(authentication), request);
    }

    @PostMapping("/payment/cash")
    public com.pharmacy.management.dto.PaymentResponseDto processCashPayment(@RequestParam Long orderId, Authentication authentication) {
        return purchaseService.processCashPayment(currentUser(authentication), orderId);
    }

    @GetMapping("/payment/payhere-params")
    public PayHerePaymentParamsDto getPayHereParams(@RequestParam Long orderId,
                                                   HttpServletRequest request,
                                                   Authentication authentication) {
        User customer = currentUser(authentication);
        Order order = orderService.getOrderWithItemsForCustomer(orderId, customer);
        Invoice invoice = invoiceRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found for order: " + orderId));
        String baseUrl = request.getScheme() + "://" + request.getServerName() +
                (request.getServerPort() == 80 || request.getServerPort() == 443 ? "" : ":" + request.getServerPort());
        return payHereService.preparePaymentParams(order, invoice, customer, baseUrl);
    }

    @GetMapping("/payment/status")
    public PaymentStatusResponseDto getPaymentStatus(@RequestParam Long orderId, Authentication authentication) {
        User customer = currentUser(authentication);
        return payHereService.getPaymentStatus(orderId, customer);
    }


    @PostMapping("/payment/transfer")
    public com.pharmacy.management.dto.PaymentResponseDto processTransferPayment(@Valid @RequestBody com.pharmacy.management.dto.TransferPaymentRequest request, Authentication authentication) {
        return purchaseService.processTransferPayment(currentUser(authentication), request);
    }

    @PostMapping("/payment/mobile")
    public com.pharmacy.management.dto.PaymentResponseDto processMobilePayment(@Valid @RequestBody com.pharmacy.management.dto.MobilePaymentRequest request, Authentication authentication) {
        return purchaseService.processMobilePayment(currentUser(authentication), request);
    }

    @GetMapping(value = "/receipts/{id}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> receipt(@PathVariable Long id, Authentication authentication) {
        User customer = currentUser(authentication);
        return ResponseEntity.ok(billingService.customerReceipt(id, customer.getId()));
    }

    @Transactional(readOnly = true)
    @GetMapping("/orders")
    public List<CustomerOrderDto> orders(Authentication authentication) {
        return orderService.findForCustomer(currentUser(authentication)).stream()
                .map(order -> CustomerOrderDto.from(order, invoiceRepository.findByOrderId(order.getId()).orElse(null)))
                .toList();
    }

    @Transactional(readOnly = true)
    @GetMapping("/orders/{id}")
    public CustomerOrderDto order(@PathVariable Long id, Authentication authentication) {
        Order order = orderService.getForCustomer(id, currentUser(authentication));
        return CustomerOrderDto.from(order, invoiceRepository.findByOrderId(order.getId()).orElse(null));
    }

    @PutMapping("/orders/{id}/cancel")
    public CustomerOrderDto cancel(@PathVariable Long id, Authentication authentication) {
        Order order = orderService.cancelForCustomer(id, currentUser(authentication));
        return CustomerOrderDto.from(order, invoiceRepository.findByOrderId(order.getId()).orElse(null));
    }

    @GetMapping("/prescriptions")
    public List<CustomerPrescriptionDto> prescriptions(Authentication authentication) {
        return prescriptionService.findForPatient(currentUser(authentication)).stream()
                .map(CustomerPrescriptionDto::from).toList();
    }

    @GetMapping("/prescriptions/{id}")
    public CustomerPrescriptionDto prescription(@PathVariable Long id, Authentication authentication) {
        com.pharmacy.management.entity.Prescription prescription = prescriptionService.get(id);
        User current = currentUser(authentication);
        if (!prescription.getPatient().getId().equals(current.getId())) {
            throw new com.pharmacy.management.exception.ResourceNotFoundException("Prescription not found: " + id);
        }
        return CustomerPrescriptionDto.from(prescription);
    }

    @PostMapping(value = "/prescriptions", consumes = "multipart/form-data")
    public ResponseEntity<CustomerPrescriptionDto> upload(
            @RequestParam(required = false) String doctorName,
            @RequestParam(required = false) String notes,
            @RequestPart(required = false) MultipartFile file,
            Authentication authentication) {
        User patient = currentUser(authentication);
        return ResponseEntity.ok(CustomerPrescriptionDto.from(
                prescriptionService.uploadForPatient(patient, doctorName, notes, file)));
    }

    @PostMapping("/payment/process-cash")
    public ResponseEntity<com.pharmacy.management.dto.PaymentResponseDto> processCash(
            @RequestParam Long orderId,
            Authentication authentication) {
        com.pharmacy.management.dto.PaymentResponseDto response =
                customerPurchaseService.processCashPayment(currentUser(authentication), orderId);
        return ResponseEntity.ok(response);
    }

    private User currentUser(Authentication authentication) {
        return userService.getUserByUsername(authentication.getName());
    }
}