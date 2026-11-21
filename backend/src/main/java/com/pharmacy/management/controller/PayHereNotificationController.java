package com.pharmacy.management.controller;

import com.pharmacy.management.service.payment.PayHereService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Slf4j
@RestController
@RequestMapping({"/api/payment/payhere", "/api/payments/payhere"})
@RequiredArgsConstructor
public class PayHereNotificationController {

    private final PayHereService payHereService;

    /**
     * Server-to-server notification callback from PayHere.
     * PayHere POSTs application/x-www-form-urlencoded data to this endpoint.
     */
    @PostMapping(value = "/notify", consumes = {MediaType.APPLICATION_FORM_URLENCODED_VALUE, MediaType.ALL_VALUE})
    public ResponseEntity<String> handlePayHereFormNotification(@RequestParam Map<String, String> params) {
        log.info("Received PayHere form notification callback: order_id={}", params.get("order_id"));
        try {
            boolean success = payHereService.processNotification(params);
            if (success) {
                return ResponseEntity.ok("OK");
            } else {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("FAILED");
            }
        } catch (Exception ex) {
            log.error("Error processing PayHere notification callback: {}", ex.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("ERROR: " + ex.getMessage());
        }
    }

    /**
     * Support for JSON payload notifications (used by test harnesses or custom webhook dispatchers).
     */
    @PostMapping(value = "/notify", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> handlePayHereJsonNotification(@RequestBody Map<String, String> params) {
        log.info("Received PayHere JSON notification callback: order_id={}", params.get("order_id"));
        try {
            boolean success = payHereService.processNotification(params);
            if (success) {
                return ResponseEntity.ok("OK");
            } else {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("FAILED");
            }
        } catch (Exception ex) {
            log.error("Error processing PayHere notification callback: {}", ex.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("ERROR: " + ex.getMessage());
        }
    }
}
