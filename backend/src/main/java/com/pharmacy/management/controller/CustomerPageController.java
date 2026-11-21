package com.pharmacy.management.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PathVariable;
import com.pharmacy.management.entity.Order;
import com.pharmacy.management.entity.Invoice;
import com.pharmacy.management.entity.Payment;
import com.pharmacy.management.entity.Receipt;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.service.OrderService;
import com.pharmacy.management.service.CustomerPurchaseService;
import com.pharmacy.management.service.SavedCardService;
import com.pharmacy.management.repository.InvoiceRepository;
import com.pharmacy.management.dto.CardPaymentRequest;
import com.pharmacy.management.dto.PaymentResponseDto;
import com.pharmacy.management.dto.ProfileUpdateRequest;
import com.pharmacy.management.service.UserService;
import com.pharmacy.management.service.CategoryService;
import com.pharmacy.management.exception.ResourceNotFoundException;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Controller
@PreAuthorize("hasRole('CUSTOMER')")
@RequiredArgsConstructor
public class CustomerPageController {
    private final UserService userService;
    private final CategoryService categoryService;
    private final OrderService orderService;
    private final CustomerPurchaseService purchaseService;
    private final SavedCardService savedCardService;
    private final InvoiceRepository invoiceRepository;
    private final com.pharmacy.management.repository.OrderRepository orderRepository;
    private final com.pharmacy.management.repository.ReceiptRepository receiptRepository;
    private final com.pharmacy.management.service.payment.PayHereService payHereService;

    @GetMapping("/customer/dashboard")
    public String dashboard(Model model) { 
        model.addAttribute("categories", categoryService.getActiveCategories());
        return "customer/dashboard"; 
    }

    @GetMapping({"/customer/orders", "/customer/order-history"})
    public String orders() { return "customer/orders"; }

    @GetMapping("/customer/cart")
    public String cart() { return "customer/cart"; }

    @GetMapping("/customer/checkout")
    public String checkout(Authentication authentication, Model model) {
        model.addAttribute("user", userService.getUserByUsername(authentication.getName()));
        return "customer/checkout";
    }

    @GetMapping("/customer/cards")
    public String cards() { return "customer/cards"; }

    @Transactional
    @GetMapping("/customer/payment")
    public String payment(@RequestParam(value = "orderId", required = false) Long orderId,
                          @RequestParam(value = "method", required = false, defaultValue = "CARD") String method,
                          Authentication authentication, Model model,
                          RedirectAttributes redirectAttributes,
                          jakarta.servlet.http.HttpServletRequest request) { 
        User customer = userService.getUserByUsername(authentication.getName());

        if (orderId == null) {
            Order pendingOrder = orderRepository.findByCustomerOrderByCreatedAtDesc(customer).stream()
                    .filter(o -> (o.getStatus() == Order.Status.PENDING || o.getStatus() == Order.Status.CONFIRMED || o.getStatus() == Order.Status.READY)
                            && o.getItems() != null && !o.getItems().isEmpty())
                    .filter(o -> {
                        Invoice inv = invoiceRepository.findByOrderId(o.getId()).orElse(null);
                        return inv == null || inv.getStatus() != Invoice.Status.PAID;
                    })
                    .findFirst()
                    .or(() -> orderRepository.findFirstByCustomerAndStatusOrderByCreatedAtDesc(customer, Order.Status.PENDING))
                    .orElse(null);
            if (pendingOrder != null) {
                return "redirect:/customer/payment?orderId=" + pendingOrder.getId() + "&method=" + method;
            } else {
                redirectAttributes.addFlashAttribute("error", "No active order to pay for. Please proceed from your cart.");
                return "redirect:/customer/cart";
            }
        }

        try {
            Order order = orderService.getOrderWithItemsForCustomer(orderId, customer);
            if (order.getItems() == null || order.getItems().isEmpty()) {
                redirectAttributes.addFlashAttribute("error", "This prescription order is awaiting pharmacist verification before payment.");
                return "redirect:/customer/orders";
            }
            order.getItems().forEach(item -> {
                item.getMedicine().getName();
                item.getMedicine().getUnitPrice();
            });

            Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseGet(() -> {
                java.math.BigDecimal subtotal = order.getItems().stream()
                        .map(it -> it.getMedicine().getUnitPrice().multiply(java.math.BigDecimal.valueOf(it.getQuantity())))
                        .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add)
                        .setScale(2, java.math.RoundingMode.HALF_UP);
                String summary = order.getItems().stream()
                        .map(it -> it.getMedicine().getName() + " x" + it.getQuantity() + " @ " + it.getMedicine().getUnitPrice())
                        .reduce((a, b) -> a + "; " + b).orElse("");
                Invoice created = invoiceRepository.save(Invoice.builder()
                        .order(order)
                        .customer(customer)
                        .subtotal(subtotal)
                        .total(subtotal)
                        .lineSummary(summary)
                        .status(Invoice.Status.ISSUED)
                        .build());
                created.setInvoiceNumber(String.format("INV-%d-%06d", java.time.LocalDate.now().getYear(), created.getId()));
                return invoiceRepository.save(created);
            });

            boolean alreadyPaid = invoice.getStatus() == Invoice.Status.PAID
                    || (invoice.getPayments() != null && invoice.getPayments().stream().anyMatch(p -> p.getStatus() == Payment.Status.PAID || p.getMethod() == Payment.Method.CASH));
            if (alreadyPaid) {
                return "redirect:/customer/receipt/" + order.getId();
            }

            if (invoice != null && payHereService != null) {
                String baseUrl = (request != null)
                        ? (request.getScheme() + "://" + request.getServerName() +
                            (request.getServerPort() == 80 || request.getServerPort() == 443 ? "" : ":" + request.getServerPort()))
                        : "http://localhost:8080";
                try {
                    com.pharmacy.management.dto.PayHerePaymentParamsDto payhereParams =
                            payHereService.preparePaymentParams(order, invoice, customer, baseUrl);
                    model.addAttribute("payhereParams", payhereParams);
                } catch (Exception ex) {
                    model.addAttribute("payhereError", ex.getMessage());
                }
            }

            model.addAttribute("customer", customer);
            model.addAttribute("order", order);
            model.addAttribute("invoice", invoice);
            model.addAttribute("savedCards", savedCardService.getSavedCards(customer));
            model.addAttribute("selectedMethod", method);
            return "customer/payment";
        } catch (ResourceNotFoundException ex) {
            redirectAttributes.addFlashAttribute("error", "Order not found or access denied.");
            return "redirect:/customer/orders";
        } catch (Exception e) {
            model.addAttribute("error", "Unable to load order details: " + e.getMessage());
            return "customer/payment";
        }
    }

    public String payment(Long orderId, String method, Authentication authentication, Model model, RedirectAttributes redirectAttributes) {
        return payment(orderId, method, authentication, model, redirectAttributes, null);
    }

    @Transactional(readOnly = true)
    @GetMapping("/customer/payment/result")
    public String paymentResult(@RequestParam(value = "orderId") Long orderId,
                                @RequestParam(value = "status", required = false) String returnStatus,
                                Authentication authentication,
                                Model model,
                                RedirectAttributes redirectAttributes) {
        User customer = userService.getUserByUsername(authentication.getName());
        try {
            Order order = orderService.getOrderWithItemsForCustomer(orderId, customer);
            Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElse(null);
            com.pharmacy.management.dto.PaymentStatusResponseDto paymentStatus = payHereService.getPaymentStatus(orderId, customer);

            model.addAttribute("order", order);
            model.addAttribute("invoice", invoice);
            model.addAttribute("paymentStatus", paymentStatus);
            model.addAttribute("returnStatus", returnStatus);
            return "customer/payment-result";
        } catch (ResourceNotFoundException ex) {
            redirectAttributes.addFlashAttribute("error", "Order not found or access denied.");
            return "redirect:/customer/orders";
        } catch (Exception ex) {
            model.addAttribute("error", "Unable to load payment result: " + ex.getMessage());
            return "customer/payment-result";
        }
    }

    @PostMapping({"/customer/payment/process", "/customer/payment/process-card"})
    public String processPayment(@RequestParam("orderId") Long orderId,
                                 @RequestParam(value = "savedCardId", required = false) String savedCardIdStr,
                                 @RequestParam(value = "cardNumber", required = false) String cardNumber,
                                 @RequestParam(value = "cardName", required = false) String cardName,
                                 @RequestParam(value = "cardholderName", required = false) String cardholderName,
                                 @RequestParam(value = "expiry", required = false) String expiry,
                                 @RequestParam(value = "expiryMonth", required = false) String reqExpiryMonth,
                                 @RequestParam(value = "expiryYear", required = false) String reqExpiryYear,
                                 @RequestParam(value = "cvv", required = false) String cvv,
                                 @RequestParam(value = "saveCard", required = false, defaultValue = "false") boolean saveCard,
                                 Authentication authentication,
                                 RedirectAttributes redirectAttributes) {
        try {
            Long savedCardId = (savedCardIdStr != null && !savedCardIdStr.isBlank() && !"NEW".equalsIgnoreCase(savedCardIdStr.trim()))
                    ? Long.valueOf(savedCardIdStr.trim()) : null;
            CardPaymentRequest request;
            if (savedCardId != null) {
                request = new CardPaymentRequest(orderId, savedCardId, null, null, null, null, null, false);
            } else {
                String expiryMonth = reqExpiryMonth != null ? reqExpiryMonth.trim() : "";
                String expiryYear = reqExpiryYear != null ? reqExpiryYear.trim() : "";

                if ((expiryMonth.isEmpty() || expiryYear.isEmpty()) && expiry != null && !expiry.isBlank()) {
                    String cleanExpiry = expiry.trim();

                    if (cleanExpiry.contains("/")) {
                        String[] parts = cleanExpiry.split("/");
                        expiryMonth = parts.length > 0 ? parts[0].trim() : "";
                        expiryYear = parts.length > 1 ? parts[1].trim() : "";
                    } else {
                        String digits = cleanExpiry.replaceAll("\\D", "");
                        if (digits.length() >= 4) {
                            expiryMonth = digits.substring(0, 2);
                            expiryYear = digits.substring(2);
                        }
                    }
                }

                String holder = (cardName != null && !cardName.isBlank()) ? cardName.trim()
                        : (cardholderName != null ? cardholderName.trim() : "");

                request = new CardPaymentRequest(
                        orderId, null, holder, cardNumber != null ? cardNumber.replaceAll("\\s+", "") : "", expiryMonth, expiryYear, cvv, saveCard
                );
            }
            PaymentResponseDto response = purchaseService.processCardPayment(
                    userService.getUserByUsername(authentication.getName()), request);

            redirectAttributes.addFlashAttribute("paymentSuccess", true);
            redirectAttributes.addFlashAttribute("transactionRef", response.transactionReference());
            return "redirect:/customer/receipt/" + orderId;
        } catch (Exception e) {
            redirectAttributes.addFlashAttribute("error", e.getMessage());
            return "redirect:/customer/payment?orderId=" + orderId + "&method=CARD";
        }
    }

    @PostMapping("/customer/payment/process-cash")
    public String processCashPayment(@RequestParam("orderId") Long orderId,
                                    Authentication authentication,
                                    RedirectAttributes redirectAttributes) {
        try {
            PaymentResponseDto response = purchaseService.processCashPayment(
                    userService.getUserByUsername(authentication.getName()), orderId);
            redirectAttributes.addFlashAttribute("paymentSuccess", true);
            redirectAttributes.addFlashAttribute("transactionRef", response.transactionReference());
            return "redirect:/customer/receipt/" + orderId;
        } catch (Exception e) {
            log.error("Failed to process cash payment for orderId={}: {}", orderId, e.getMessage(), e);
            redirectAttributes.addFlashAttribute("error", e.getMessage());
            return "redirect:/customer/payment?orderId=" + orderId + "&method=CASH";
        }
    }


    @PostMapping("/customer/payment/process-transfer")
    public String processTransferPayment(@RequestParam("orderId") Long orderId,
                                        @RequestParam("bankName") String bankName,
                                        @RequestParam("senderAccount") String senderAccount,
                                        @RequestParam("transactionReference") String transactionReference,
                                        @RequestParam(value = "notes", required = false) String notes,
                                        Authentication authentication,
                                        RedirectAttributes redirectAttributes) {
        try {
            com.pharmacy.management.dto.TransferPaymentRequest request =
                    new com.pharmacy.management.dto.TransferPaymentRequest(orderId, bankName, senderAccount, transactionReference, notes);
            PaymentResponseDto response = purchaseService.processTransferPayment(
                    userService.getUserByUsername(authentication.getName()), request);
            redirectAttributes.addFlashAttribute("paymentSuccess", true);
            redirectAttributes.addFlashAttribute("transactionRef", response.transactionReference());
            return "redirect:/customer/receipt/" + orderId;
        } catch (Exception e) {
            redirectAttributes.addFlashAttribute("error", e.getMessage());
            return "redirect:/customer/payment?orderId=" + orderId + "&method=TRANSFER";
        }
    }

    @PostMapping("/customer/payment/process-mobile")
    public String processMobilePayment(@RequestParam("orderId") Long orderId,
                                      @RequestParam("mobileProvider") String mobileProvider,
                                      @RequestParam("mobileNumber") String mobileNumber,
                                      @RequestParam("transactionReference") String transactionReference,
                                      Authentication authentication,
                                      RedirectAttributes redirectAttributes) {
        try {
            com.pharmacy.management.dto.MobilePaymentRequest request =
                    new com.pharmacy.management.dto.MobilePaymentRequest(orderId, mobileProvider, mobileNumber, transactionReference);
            PaymentResponseDto response = purchaseService.processMobilePayment(
                    userService.getUserByUsername(authentication.getName()), request);
            redirectAttributes.addFlashAttribute("paymentSuccess", true);
            redirectAttributes.addFlashAttribute("transactionRef", response.transactionReference());
            return "redirect:/customer/receipt/" + orderId;
        } catch (Exception e) {
            redirectAttributes.addFlashAttribute("error", e.getMessage());
            return "redirect:/customer/payment?orderId=" + orderId + "&method=MOBILE";
        }
    }

    @GetMapping("/customer/payment/success")
    public String paymentSuccess() { return "customer/payment-success"; }

    @Transactional(readOnly = true)
    @GetMapping("/customer/receipt/{id}")
    public String customerReceipt(@PathVariable Long id, Authentication authentication, Model model) {
        User customer = userService.getUserByUsername(authentication.getName());

        com.pharmacy.management.entity.Receipt receipt = receiptRepository.findByOrderIdAndCustomer(id, customer)
                .or(() -> receiptRepository.findByIdAndCustomer(id, customer))
                .orElse(null);

        Invoice invoice;
        Order order;
        Payment payment;

        if (receipt != null) {
            invoice = receipt.getInvoice();
            order = receipt.getOrder();
            payment = receipt.getPayment();
        } else {
            invoice = invoiceRepository.findByIdAndCustomerId(id, customer.getId())
                    .orElseGet(() -> invoiceRepository.findByOrderId(id)
                            .filter(inv -> inv.getCustomer().getId().equals(customer.getId()))
                            .orElseThrow(() -> new ResourceNotFoundException("Receipt not found.")));
            order = invoice.getOrder();
            payment = invoice.getPayments().isEmpty() ? null : invoice.getPayments().get(invoice.getPayments().size() - 1);
        }

        if (order != null && order.getItems() != null) {
            order.getItems().forEach(item -> {
                if (item.getMedicine() != null) {
                    item.getMedicine().getName();
                    item.getMedicine().getUnitPrice();
                }
            });
        }
        model.addAttribute("receipt", receipt);
        model.addAttribute("invoice", invoice);
        model.addAttribute("order", order);
        model.addAttribute("payment", payment);
        return "customer/receipt";
    }

    @GetMapping("/customer/orders/{id}")
    public String orderDetails() { return "customer/order-details"; }

    @GetMapping("/customer/prescriptions")
    public String prescriptions() { return "customer/prescriptions"; }

    @GetMapping("/customer/prescriptions/upload")
    public String prescriptionUpload() { return "customer/prescription-upload"; }

    @GetMapping("/customer/profile")
    public String profile(Authentication authentication, Model model) {
        User user = userService.getUserByUsername(authentication.getName());
        model.addAttribute("user", user);
        ProfileUpdateRequest request = new ProfileUpdateRequest();
        request.setFullName(user.getFullName());
        request.setEmail(user.getEmail());
        request.setPhone(user.getPhone());
        model.addAttribute("profileUpdateRequest", request);
        return "customer/profile";
    }

    @PostMapping("/customer/profile")
    public String updateProfile(@Valid @ModelAttribute("profileUpdateRequest") ProfileUpdateRequest request,
                                BindingResult bindingResult,
                                Authentication authentication,
                                Model model,
                                RedirectAttributes redirectAttributes) {
        if (bindingResult.hasErrors()) {
            model.addAttribute("user", userService.getUserByUsername(authentication.getName()));
            return "customer/profile";
        }
        try {
            userService.updateProfile(authentication.getName(), request);
            redirectAttributes.addFlashAttribute("successMsg", "Profile updated successfully.");
        } catch (RuntimeException exception) {
            redirectAttributes.addFlashAttribute("errorMsg", exception.getMessage());
        }
        return "redirect:/customer/profile";
    }
}