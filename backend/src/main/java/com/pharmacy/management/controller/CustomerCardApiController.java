package com.pharmacy.management.controller;

import com.pharmacy.management.dto.*;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.service.CustomerPurchaseService;
import com.pharmacy.management.service.SavedCardService;
import com.pharmacy.management.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customer")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class CustomerCardApiController {

    private final SavedCardService savedCardService;
    private final CustomerPurchaseService purchaseService;
    private final UserService userService;

    @GetMapping("/cards")
    public List<SavedCardResponse> getCards(Authentication authentication) {
        return savedCardService.getSavedCards(currentUser(authentication));
    }

    @PostMapping("/cards")
    public SavedCardResponse addCard(@Valid @RequestBody AddCardRequest request, Authentication authentication) {
        return savedCardService.addCard(currentUser(authentication), request);
    }

    @PutMapping("/cards/{id}/default")
    public ResponseEntity<Void> setDefaultCard(@PathVariable Long id, Authentication authentication) {
        savedCardService.setDefaultCard(id, currentUser(authentication));
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/cards/{id}")
    public ResponseEntity<Void> removeCard(@PathVariable Long id, Authentication authentication) {
        savedCardService.removeCard(id, currentUser(authentication));
        return ResponseEntity.ok().build();
    }

    @PostMapping("/payments/card")
    public PaymentResponseDto processCardPayment(@Valid @RequestBody CardPaymentRequest request, Authentication authentication) {
        return purchaseService.processCardPayment(currentUser(authentication), request);
    }

    private User currentUser(Authentication authentication) {
        return userService.getUserByUsername(authentication.getName());
    }
}
