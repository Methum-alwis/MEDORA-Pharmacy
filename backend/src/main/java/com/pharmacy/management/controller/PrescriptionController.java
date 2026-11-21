package com.pharmacy.management.controller;

import com.pharmacy.management.entity.Prescription;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.service.PrescriptionService;
import com.pharmacy.management.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.pharmacy.management.entity.Role;
import com.pharmacy.management.service.FileStorageService;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;

import java.net.MalformedURLException;
import java.nio.file.Path;
import java.util.List;

@RestController
@RequestMapping("/api/prescriptions")
@RequiredArgsConstructor
public class PrescriptionController {
    private final PrescriptionService prescriptionService;
    private final UserService userService;
    private final FileStorageService fileStorageService;

    @GetMapping
    @PreAuthorize("hasAnyRole('PHARMACIST', 'CASHIER', 'ADMIN')")
    public List<Prescription> list(@RequestParam(required = false) Prescription.Status status,
                                   @RequestParam(required = false) String query,
                                   @RequestParam(required = false) java.time.LocalDate fromDate,
                                   @RequestParam(required = false) java.time.LocalDate toDate) {
        return prescriptionService.searchStaff(status, query, fromDate, toDate);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'PHARMACIST', 'CASHIER', 'ADMIN')")
    public ResponseEntity<?> getDetails(@PathVariable Long id, Authentication authentication) {
        Prescription prescription = prescriptionService.get(id);
        User currentUser = currentUser(authentication);
        if (currentUser.getRole().getName() == Role.RoleName.CUSTOMER) {
            if (!prescription.getPatient().getId().equals(currentUser.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(java.util.Map.of("message", "Access denied."));
            }
        }
        return ResponseEntity.ok(prescription);
    }

    @PostMapping(consumes = "multipart/form-data")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<Prescription> upload(
                                               @RequestParam(required = false) String doctorName,
                                               @RequestParam(required = false) String notes,
                                               @RequestPart(required = false) MultipartFile file,
                                               Authentication authentication) {
        return ResponseEntity.ok(prescriptionService.uploadForPatient(
                userService.getUserByUsername(authentication.getName()), doctorName, notes, file));
    }

    @RequestMapping(value = "/{id}/verify", method = {RequestMethod.PUT, RequestMethod.POST})
    @PreAuthorize("hasAnyRole('PHARMACIST', 'ADMIN')")
    public Prescription verify(@PathVariable Long id,
                               @RequestBody(required = false) com.pharmacy.management.dto.PrescriptionVerificationRequest request,
                               Authentication authentication) {
        return prescriptionService.verify(id, request, currentUser(authentication));
    }

    @RequestMapping(value = "/{id}/reject", method = {RequestMethod.PUT, RequestMethod.POST})
    @PreAuthorize("hasAnyRole('PHARMACIST', 'ADMIN')")
    public Prescription reject(@PathVariable Long id,
                               @RequestParam(required = false) String reason,
                               @RequestBody(required = false) java.util.Map<String, String> body,
                               Authentication authentication) {
        String effectiveReason = reason;
        if ((effectiveReason == null || effectiveReason.isBlank()) && body != null && body.containsKey("reason")) {
            effectiveReason = body.get("reason");
        }
        return prescriptionService.reject(id, effectiveReason, currentUser(authentication));
    }

    @GetMapping("/{id}/file")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'PHARMACIST', 'CASHIER', 'ADMIN')")
    public ResponseEntity<Resource> getFile(@PathVariable Long id, Authentication authentication) {
        Prescription prescription = prescriptionService.get(id);
        User currentUser = currentUser(authentication);

        // Only customers are restricted to their own prescriptions; staff can view all
        if (currentUser.getRole().getName() == Role.RoleName.CUSTOMER) {
            if (!prescription.getPatient().getId().equals(currentUser.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }
        
        if (prescription.getFilePath() == null) {
            return ResponseEntity.notFound().build();
        }
        
        Path filePath = fileStorageService.loadFileAsResource(prescription.getFilePath());
        Resource resource;
        try {
            resource = new UrlResource(filePath.toUri());
            if (!resource.exists()) {
                return ResponseEntity.notFound().build();
            }
        } catch (MalformedURLException ex) {
            return ResponseEntity.notFound().build();
        }
        
        String contentType = prescription.getFileType() != null ? prescription.getFileType() : "application/octet-stream";
        
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + prescription.getFileName() + "\"")
                .body(resource);
    }

    private User currentUser(Authentication authentication) {
        return userService.getUserByUsername(authentication.getName());
    }
}
