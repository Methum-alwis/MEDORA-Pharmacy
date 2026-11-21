package com.pharmacy.management.controller;

import com.pharmacy.management.dto.LowStockAlertDto;
import com.pharmacy.management.dto.MedicineDetailsDto;
import com.pharmacy.management.dto.MedicineRequest;
import com.pharmacy.management.dto.OrderRequest;
import com.pharmacy.management.dto.UpdateStockRequest;
import com.pharmacy.management.dto.UpdateStockResponse;
import com.pharmacy.management.entity.Order;
import com.pharmacy.management.entity.Prescription;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.service.FileStorageService;
import com.pharmacy.management.service.InventoryService;
import com.pharmacy.management.service.OrderService;
import com.pharmacy.management.service.PrescriptionService;
import com.pharmacy.management.service.UserService;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import java.net.MalformedURLException;
import java.nio.file.Path;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/pharmacist")
@PreAuthorize("hasRole('PHARMACIST')")
@RequiredArgsConstructor
public class PharmacistController {
    private final InventoryService inventoryService;
    private final PrescriptionService prescriptionService;
    private final OrderService orderService;
    private final UserService userService;
    private final FileStorageService fileStorageService;

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        var medicines = inventoryService.search(null);
        var prescriptions = prescriptionService.search(null);
        var orders = orderService.search(null, null);
        Map<String, Object> metrics = new LinkedHashMap<>();
        metrics.put("totalMedicines", medicines.size());
        metrics.put("availableMedicines", medicines.stream().filter(medicine -> medicine.isActive() && medicine.getStockQuantity() > 0).count());
        metrics.put("lowStockMedicines", inventoryService.getLowStockAlerts().size());
        metrics.put("expiringSoon", inventoryService.expiringSoon(30).size());
        metrics.put("expired", inventoryService.expired().size());
        metrics.put("pendingPrescriptions", prescriptions.stream().filter(p -> p.getStatus() == Prescription.Status.PENDING).count());
        metrics.put("verifiedPrescriptions", prescriptions.stream().filter(p -> p.getStatus() == Prescription.Status.VERIFIED).count());
        metrics.put("rejectedPrescriptions", prescriptions.stream().filter(p -> p.getStatus() == Prescription.Status.REJECTED).count());
        metrics.put("pendingOrders", orders.stream().filter(o -> o.getStatus() == Order.Status.PENDING).count());
        metrics.put("readyOrders", orders.stream().filter(o -> o.getStatus() == Order.Status.READY).count());
        return metrics;
    }

    @GetMapping("/medicines")
    public Object medicines(@RequestParam(required = false) String query,
                            @RequestParam(required = false) Long categoryId,
                            @RequestParam(required = false) Long category) {
        Long effectiveCategoryId = categoryId != null ? categoryId : category;
        return inventoryService.search(query, effectiveCategoryId);
    }

    @GetMapping({"/medicines/{id}", "/inventory/{id}"})
    public MedicineDetailsDto getMedicineDetails(@PathVariable Long id) {
        return inventoryService.getMedicineDetails(id);
    }

    @PostMapping("/medicines")
    public ResponseEntity<?> createMedicine(@Valid @RequestBody MedicineRequest request) {
        return ResponseEntity.ok(inventoryService.create(request));
    }

    @PutMapping("/medicines/{id}")
    public Object updateMedicine(@PathVariable Long id, @Valid @RequestBody MedicineRequest request) {
        return inventoryService.update(id, request);
    }

    @PostMapping("/medicines/{id}/image")
    public Object uploadMedicineImage(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        return inventoryService.uploadMedicineImage(id, file);
    }

    @DeleteMapping("/medicines/{id}")
    public ResponseEntity<?> deleteMedicine(@PathVariable Long id) {
        inventoryService.deleteMedicine(id);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Medicine successfully deleted/deactivated from catalog.",
                "id", id
        ));
    }

    @PostMapping({"/medicines/{id}/restock", "/inventory/{id}/restock"})
    public ResponseEntity<?> restockMedicine(@PathVariable Long id,
                                             @Valid @RequestBody com.pharmacy.management.dto.RestockRequest request,
                                             Authentication authentication) {
        var batch = inventoryService.restock(id, request, currentUser(authentication));
        return ResponseEntity.ok(com.pharmacy.management.dto.MedicineBatchDto.from(batch));
    }

    @PutMapping({"/medicines/{id}/stock", "/inventory/{id}/stock"})
    public ResponseEntity<UpdateStockResponse> updateStock(@PathVariable Long id,
                                                           @Valid @RequestBody UpdateStockRequest request,
                                                           Authentication authentication) {
        var response = inventoryService.updateStock(id, request, currentUser(authentication));
        return ResponseEntity.ok(response);
    }

    @GetMapping("/medicines/{id}/batches")
    public Object getMedicineBatches(@PathVariable Long id) {
        return inventoryService.getBatches(id).stream()
                .map(com.pharmacy.management.dto.MedicineBatchDto::from)
                .toList();
    }

    @GetMapping("/inventory")
    public Object inventory(@RequestParam(required = false) String query,
                            @RequestParam(required = false) Long categoryId,
                            @RequestParam(required = false) Long category) {
        Long effectiveCategoryId = categoryId != null ? categoryId : category;
        return inventoryService.search(query, effectiveCategoryId);
    }

    @GetMapping({"/inventory/low-stock", "/alerts/low-stock", "/low-stock-alerts"})
    public Object lowStock() {
        return inventoryService.getLowStockAlerts();
    }

    @GetMapping("/inventory/expiry")
    public Object expiry(@RequestParam(defaultValue = "30") int days) {
        return inventoryService.expiringSoon(days);
    }

    @GetMapping("/inventory/expired")
    public Object expired() {
        return inventoryService.expired();
    }

    @GetMapping("/inventory/history")
    public Object inventoryHistory() {
        return inventoryService.history();
    }

    @GetMapping("/prescriptions")
    public Object prescriptions(@RequestParam(required = false) Prescription.Status status,
                                @RequestParam(required = false) String query,
                                @RequestParam(required = false) java.time.LocalDate fromDate,
                                @RequestParam(required = false) java.time.LocalDate toDate) {
        return prescriptionService.searchStaff(status, query, fromDate, toDate);
    }

    @GetMapping("/prescriptions/{id}")
    public Prescription prescription(@PathVariable Long id) {
        return prescriptionService.get(id);
    }

    @GetMapping("/prescriptions/{id}/file")
    public ResponseEntity<Resource> prescriptionFile(@PathVariable Long id) {
        Prescription prescription = prescriptionService.get(id);
        if (prescription.getFilePath() == null) {
            return ResponseEntity.notFound().build();
        }
        Path filePath = fileStorageService.loadFileAsResource(prescription.getFilePath());
        Resource resource;
        try {
            resource = new UrlResource(filePath.toUri());
            if (!resource.exists()) return ResponseEntity.notFound().build();
        } catch (MalformedURLException ex) {
            return ResponseEntity.notFound().build();
        }
        String contentType = prescription.getFileType() != null ? prescription.getFileType() : MediaType.APPLICATION_OCTET_STREAM_VALUE;
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + prescription.getFileName() + "\"")
                .body(resource);
    }

    @RequestMapping(value = "/prescriptions/{id}/verify", method = {RequestMethod.POST, RequestMethod.PUT})
    public Prescription verifyPrescription(@PathVariable Long id,
                                           @RequestBody(required = false) com.pharmacy.management.dto.PrescriptionVerificationRequest request,
                                           Authentication authentication) {
        return prescriptionService.verify(id, request, currentUser(authentication));
    }

    @RequestMapping(value = "/prescriptions/{id}/reject", method = {RequestMethod.POST, RequestMethod.PUT})
    public Prescription rejectPrescription(@PathVariable Long id,
                                           @RequestParam(required = false) String reason,
                                           @RequestBody(required = false) java.util.Map<String, String> body,
                                           Authentication authentication) {
        String effectiveReason = reason;
        if ((effectiveReason == null || effectiveReason.isBlank()) && body != null && body.containsKey("reason")) {
            effectiveReason = body.get("reason");
        }
        return prescriptionService.reject(id, effectiveReason, currentUser(authentication));
    }

    @GetMapping("/orders")
    public Object orders(@RequestParam(required = false) Order.Status status,
                         @RequestParam(required = false) String query) {
        return orderService.search(status, query);
    }

    @PostMapping("/orders")
    public Order createOrder(@Valid @RequestBody OrderRequest request) {
        return orderService.create(request);
    }

    @GetMapping("/orders/{id}")
    public Order order(@PathVariable Long id) {
        return orderService.get(id);
    }

    @PostMapping("/orders/{id}/dispense")
    public Order dispense(@PathVariable Long id, Authentication authentication) {
        return orderService.dispense(id, currentUser(authentication));
    }

    private User currentUser(Authentication authentication) {
        return userService.getUserByUsername(authentication.getName());
    }
}
