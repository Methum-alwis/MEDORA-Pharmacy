package com.pharmacy.management.service;

import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.StockAlertLog;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.repository.StockAlertLogRepository;
import com.pharmacy.management.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Service for dispatching low-stock email alerts via Gmail SMTP (US20).
 * Queries active pharmacists from MySQL and sends alert notifications
 * using configured Spring Mail support without hardcoded credentials.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class StockAlertEmailService {

    private final JavaMailSender mailSender;
    private final UserRepository userRepository;
    private final StockAlertLogRepository stockAlertLogRepository;

    @Value("${app.mail.alerts.enabled:true}")
    private boolean alertsEnabled;

    @Value("${app.mail.from:noreply@northstarpharmacy.local}")
    private String fromEmail;

    /**
     * Sends low-stock alert email to all active pharmacists configured in MySQL.
     *
     * @param medicine       The medicine that triggered the alert
     * @param availableStock Current non-expired stock in MySQL
     * @param threshold      Low stock threshold (reorder point)
     * @param status         Alert status ("LOW STOCK" or "OUT OF STOCK")
     * @return true if at least one email was successfully dispatched
     */
    public boolean sendLowStockAlert(Medicine medicine, int availableStock, int threshold, String status) {
        if (!alertsEnabled) {
            log.info("Low-stock email alerts are disabled via configuration.");
            return false;
        }

        List<User> pharmacists = userRepository.findByRole_NameAndActiveTrue(Role.RoleName.PHARMACIST);
        List<String> recipientEmails = pharmacists.stream()
                .map(User::getEmail)
                .filter(email -> email != null && !email.isBlank())
                .distinct()
                .toList();

        if (recipientEmails.isEmpty()) {
            log.warn("No active pharmacist email addresses configured in database for low-stock alert on: {}", medicine.getName());
            return false;
        }

        String subject = "LOW STOCK ALERT - " + medicine.getName();
        String messageBody = buildEmailBody(medicine.getName(), availableStock, threshold, status);

        boolean anySuccess = false;
        for (String recipient : recipientEmails) {
            try {
                String sender = (fromEmail != null && !fromEmail.trim().isEmpty()) ? fromEmail.trim() : "noreply@northstarpharmacy.local";
                SimpleMailMessage mailMessage = new SimpleMailMessage();
                mailMessage.setFrom(sender);
                mailMessage.setTo(recipient);
                mailMessage.setSubject(subject);
                mailMessage.setText(messageBody);

                mailSender.send(mailMessage);
                anySuccess = true;
                log.info("Dispatched low-stock Gmail alert for '{}' to {}", medicine.getName(), recipient);

                if (stockAlertLogRepository != null) {
                    stockAlertLogRepository.save(StockAlertLog.builder()
                            .medicine(medicine)
                            .medicineName(medicine.getName())
                            .availableStock(availableStock)
                            .threshold(threshold)
                            .status(status)
                            .recipientEmail(recipient)
                            .build());
                }
            } catch (MailException ex) {
                log.error("Failed to deliver low-stock Gmail alert to {}: {}", recipient, ex.getMessage());
            } catch (Exception ex) {
                log.error("Unexpected error sending low-stock email to {}: {}", recipient, ex.getMessage());
            }
        }

        return anySuccess;
    }

    /**
     * Constructs the exact plain-text email message required for US20.
     */
    public String buildEmailBody(String medicineName, int availableStock, int threshold, String status) {
        return "Dear Pharmacist,\n\n"
                + "The following medicine has reached the low-stock level:\n\n"
                + "Medicine: " + medicineName + "\n"
                + "Available Stock: " + availableStock + "\n"
                + "Low Stock Threshold: " + threshold + "\n"
                + "Status: " + status + "\n\n"
                + "Please restock this medicine.\n\n"
                + "Pharmacy Management System";
    }
}
