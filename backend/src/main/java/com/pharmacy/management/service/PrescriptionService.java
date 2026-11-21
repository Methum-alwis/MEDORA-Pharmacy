package com.pharmacy.management.service;

import com.pharmacy.management.dto.PrescriptionVerificationRequest;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.exception.ResourceNotFoundException;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PrescriptionService {
    private final PrescriptionRepository prescriptionRepository;
    private final PrescriptionMedicineRepository prescriptionMedicineRepository;
    private final OrderRepository orderRepository;
    private final MedicineRepository medicineRepository;
    private final InventoryService inventoryService;
    private final InvoiceRepository invoiceRepository;
    private final UserService userService;
    private final ActivityLogService activityLogService;
    private final FileStorageService fileStorageService;

    public List<Prescription> search(Prescription.Status status) {
        List<Prescription> prescriptions = status == null
                ? prescriptionRepository.findAllByOrderByCreatedAtDesc()
                : prescriptionRepository.findByStatusOrderByCreatedAtDesc(status);
        prescriptions.forEach(this::populateRelatedOrderId);
        return prescriptions;
    }

    public List<Prescription> searchStaff(Prescription.Status status, String query, LocalDate fromDate, LocalDate toDate) {
        String normalizedQuery = query == null || query.isBlank() ? null : query.trim();
        Long prescriptionId = null;
        String customerQuery = normalizedQuery;
        if (normalizedQuery != null && normalizedQuery.matches("(?i)#?RX-?\\d+")) {
            String digits = normalizedQuery.replaceAll("(?i)#?RX-?", "");
            prescriptionId = Long.valueOf(digits);
            customerQuery = null;
        } else if (normalizedQuery != null && normalizedQuery.matches("\\d+")) {
            prescriptionId = Long.valueOf(normalizedQuery);
            customerQuery = null;
        }
        LocalDateTime from = fromDate == null ? null : fromDate.atStartOfDay();
        LocalDateTime to = toDate == null ? null : toDate.plusDays(1).atStartOfDay();
        List<Prescription> prescriptions = prescriptionRepository.searchPrescriptions(prescriptionId, customerQuery, status, from, to);
        prescriptions.forEach(this::populateRelatedOrderId);
        return prescriptions;
    }

    public List<Prescription> findForPatient(User patient) {
        List<Prescription> prescriptions = prescriptionRepository.findByPatientOrderByCreatedAtDesc(patient);
        prescriptions.forEach(this::populateRelatedOrderId);
        return prescriptions;
    }

    @Transactional
    public Prescription upload(Long patientId, String doctorName, String notes, MultipartFile file) {
        User patient = userService.getUserById(patientId);
        return uploadForPatient(patient, doctorName, notes, file);
    }

    @Transactional
    public Prescription uploadForPatient(User patient, String doctorName, String notes, MultipartFile file) {
        String fileName = null;
        String filePath = null;
        String fileType = null;
        Long fileSize = null;

        if (file != null && !file.isEmpty()) {
            fileName = file.getOriginalFilename();
            filePath = fileStorageService.storeFile(file);
            fileType = file.getContentType();
            fileSize = file.getSize();
        }

        Prescription prescription = Prescription.builder()
                .patient(patient)
                .patientName(patient.getFullName() != null ? patient.getFullName() : patient.getUsername())
                .doctorName(doctorName)
                .notes(notes)
                .fileName(fileName)
                .filePath(filePath)
                .fileType(fileType)
                .fileSize(fileSize)
                .status(Prescription.Status.PENDING)
                .build();
        prescription = prescriptionRepository.save(prescription);

        // Automatically create a NEW related Order in PENDING status
        Order order = Order.builder()
                .customer(patient)
                .prescription(prescription)
                .status(Order.Status.PENDING)
                .notes("Prescription Order for RX-" + prescription.getId())
                .stockReserved(false)
                .createdAt(LocalDateTime.now())
                .build();
        order = orderRepository.save(order);
        prescription.setRelatedOrderId(order.getId());

        activityLogService.log(patient, "PRESCRIPTION_UPLOADED",
                "Uploaded prescription #" + prescription.getId() + " and created related Order #" + order.getId());

        return prescription;
    }

    @Transactional
    public Prescription verify(Long id, User reviewer) {
        return verify(id, null, reviewer);
    }

    @Transactional
    public Prescription verify(Long id, PrescriptionVerificationRequest request, User reviewer) {
        Prescription prescription = get(id);
        if (prescription.getStatus() != Prescription.Status.PENDING) {
            throw new ValidationException("Only pending prescriptions can be verified.");
        }

        // 1. Save review remarks
        if (request != null && request.getRemarks() != null && !request.getRemarks().isBlank()) {
            prescription.setReviewRemarks(request.getRemarks().trim());
        }

        // 2. Find or create the related Order
        Order existingOrder = orderRepository.findFirstByPrescription(prescription).orElse(null);
        if (existingOrder == null) {
            existingOrder = orderRepository.save(Order.builder()
                    .customer(prescription.getPatient())
                    .prescription(prescription)
                    .status(Order.Status.PENDING)
                    .notes("Prescription Order for RX-" + prescription.getId())
                    .stockReserved(false)
                    .createdAt(LocalDateTime.now())
                    .build());
        }
        Order order = existingOrder;

        // 3. Process selected medicines if provided
        if (request != null && request.getItems() != null && !request.getItems().isEmpty()) {
            prescription.getMedicines().clear();
            order.getItems().clear();

            BigDecimal subtotal = BigDecimal.ZERO;
            StringBuilder lineSummary = new StringBuilder();

            for (PrescriptionVerificationRequest.PrescriptionMedicineItemDto itemDto : request.getItems()) {
                if (itemDto.getQuantity() == null || itemDto.getQuantity() <= 0) {
                    throw new ValidationException("Quantity must be greater than 0 for medicine: " + itemDto.getMedicineName());
                }

                Medicine medicine = null;
                if (itemDto.getMedicineId() != null) {
                    medicine = medicineRepository.findById(itemDto.getMedicineId()).orElse(null);
                }
                if (medicine == null && itemDto.getMedicineName() != null && !itemDto.getMedicineName().isBlank()) {
                    String searchName = itemDto.getMedicineName().trim();
                    medicine = medicineRepository.findFirstByNameIgnoreCase(searchName)
                            .orElseGet(() -> medicineRepository.findFirstByNameContainingIgnoreCase(searchName).orElse(null));
                }

                if (medicine == null) {
                    throw new ValidationException("Selected medicine must exist in inventory: "
                            + (itemDto.getMedicineName() != null ? itemDto.getMedicineName() : "ID #" + itemDto.getMedicineId()));
                }

                if (!medicine.isActive()) {
                    throw new ValidationException("Medicine is inactive: " + medicine.getName());
                }

                int availableStock = inventoryService.calculateAvailableStock(medicine);
                if (availableStock <= 0) {
                    throw new ValidationException("Medicine is out of stock or expired: " + medicine.getName());
                }
                if (availableStock < itemDto.getQuantity()) {
                    throw new ValidationException("Insufficient available non-expired stock for medicine: " + medicine.getName()
                            + " (Available: " + availableStock + ", Requested: " + itemDto.getQuantity() + ")");
                }

                String resolvedMedicineName = medicine.getName();

                // Save to PrescriptionMedicine
                PrescriptionMedicine pm = PrescriptionMedicine.builder()
                        .prescription(prescription)
                        .medicine(medicine)
                        .medicineName(resolvedMedicineName)
                        .quantity(itemDto.getQuantity())
                        .createdAt(LocalDateTime.now())
                        .build();
                prescription.addMedicine(pm);

                // Save to OrderItem & reserve stock from valid inventory
                OrderItem orderItem = OrderItem.builder()
                        .order(order)
                        .medicine(medicine)
                        .medicineName(resolvedMedicineName)
                        .quantity(itemDto.getQuantity())
                        .unitPrice(medicine.getUnitPrice())
                        .subtotal(medicine.getUnitPrice().multiply(BigDecimal.valueOf(itemDto.getQuantity())))
                        .build();
                order.addItem(orderItem);

                inventoryService.reserveStock(medicine.getId(), itemDto.getQuantity());

                BigDecimal itemTotal = medicine.getUnitPrice().multiply(BigDecimal.valueOf(itemDto.getQuantity()));
                subtotal = subtotal.add(itemTotal);
                if (!lineSummary.isEmpty()) lineSummary.append(", ");
                lineSummary.append(medicine.getName()).append(" x").append(itemDto.getQuantity());

            }

            // Confirm order and reserve stock
            order.setStatus(Order.Status.CONFIRMED);
            order.setStockReserved(true);
            order = orderRepository.save(order);

            // Create or update Invoice for this order
            if (order.getItems() != null && !order.getItems().isEmpty()) {
                Invoice existingInvoice = invoiceRepository.findByOrderId(order.getId()).orElse(null);
                if (existingInvoice == null) {
                    existingInvoice = Invoice.builder()
                            .order(order)
                            .customer(prescription.getPatient())
                            .build();
                }
                Invoice invoice = existingInvoice;
                invoice.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
                invoice.setTotal(subtotal.setScale(2, RoundingMode.HALF_UP));
                invoice.setLineSummary(lineSummary.toString());
                invoice.setStatus(Invoice.Status.ISSUED);
                invoice.setCreatedAt(LocalDateTime.now());
                invoice = invoiceRepository.save(invoice);
                if (invoice.getInvoiceNumber() == null) {
                    invoice.setInvoiceNumber(String.format("INV-%d-%06d", LocalDate.now().getYear(), invoice.getId()));
                    invoiceRepository.save(invoice);
                }
            }
        } else {
            // Confirm order without new items if already prepared
            order.setStatus(Order.Status.CONFIRMED);
            order = orderRepository.save(order);
        }

        // 4. Update prescription status
        prescription.setStatus(Prescription.Status.VERIFIED);
        prescription.setReviewedBy(reviewer);
        prescription.setReviewedAt(LocalDateTime.now());
        prescription.setRejectionReason(null);
        prescription.setRelatedOrderId(order.getId());
        prescription = prescriptionRepository.save(prescription);

        activityLogService.log(reviewer, "PRESCRIPTION_VERIFIED",
                "Verified prescription #" + id + " with " + prescription.getMedicines().size()
                        + " medicines. Related Order #" + order.getId() + " confirmed.");

        return prescription;
    }

    @Transactional
    public Prescription reject(Long id, String reason, User reviewer) {
        Prescription prescription = get(id);
        if (prescription.getStatus() != Prescription.Status.PENDING) {
            throw new ValidationException("Only pending prescriptions can be rejected.");
        }
        if (reason == null || reason.trim().isBlank()) {
            throw new ValidationException("Rejection must include a reason.");
        }
        prescription.setStatus(Prescription.Status.REJECTED);
        prescription.setReviewedBy(reviewer);
        prescription.setReviewedAt(LocalDateTime.now());
        prescription.setRejectionReason(reason.trim());

        // Cancel related order if still pending
        orderRepository.findFirstByPrescription(prescription).ifPresent(order -> {
            if (order.getStatus() == Order.Status.PENDING) {
                order.setStatus(Order.Status.CANCELLED);
                orderRepository.save(order);
            }
        });

        activityLogService.log(reviewer, "PRESCRIPTION_REJECTED", "Rejected prescription #" + id);
        return prescriptionRepository.save(prescription);
    }

    public Prescription get(Long id) {
        Prescription prescription = prescriptionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found: " + id));
        populateRelatedOrderId(prescription);
        return prescription;
    }

    private void populateRelatedOrderId(Prescription prescription) {
        if (prescription != null && prescription.getRelatedOrderId() == null) {
            orderRepository.findFirstByPrescription(prescription)
                    .ifPresent(order -> prescription.setRelatedOrderId(order.getId()));
        }
    }
}
