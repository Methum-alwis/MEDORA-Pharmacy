package com.pharmacy.management.service;

import com.pharmacy.management.dto.MedicineRequest;
import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.entity.InventoryTransaction;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.exception.ResourceNotFoundException;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.MedicineRepository;
import com.pharmacy.management.repository.InventoryTransactionRepository;
import com.pharmacy.management.repository.CategoryRepository;
import com.pharmacy.management.entity.Category;
import com.pharmacy.management.dto.RestockRequest;
import com.pharmacy.management.dto.MedicineDetailsDto;
import com.pharmacy.management.dto.MedicineBatchDto;
import com.pharmacy.management.dto.UpdateStockRequest;
import com.pharmacy.management.dto.UpdateStockResponse;
import com.pharmacy.management.entity.MedicineBatch;
import com.pharmacy.management.repository.MedicineBatchRepository;
import com.pharmacy.management.dto.LowStockAlertDto;
import com.pharmacy.management.util.MedicineImages;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.time.LocalDate;
import java.util.UUID;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import com.pharmacy.management.repository.CartItemRepository;
import com.pharmacy.management.repository.OrderItemRepository;
import com.pharmacy.management.repository.PrescriptionMedicineRepository;
import java.io.IOException;
import java.math.BigDecimal;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class InventoryService {
    private final MedicineRepository medicineRepository;
    private final InventoryTransactionRepository inventoryTransactionRepository;
    private final CategoryRepository categoryRepository;
    private final CartItemRepository cartItemRepository;
    private final MedicineBatchRepository medicineBatchRepository;
    private final StockAlertEmailService stockAlertEmailService;
    private final OrderItemRepository orderItemRepository;
    private final PrescriptionMedicineRepository prescriptionMedicineRepository;

    public List<Medicine> search(String query) {
        return search(query, null);
    }

    public List<Medicine> search(String query, Long categoryId) {
        String cleanQuery = (query != null && !query.isBlank()) ? query.trim() : null;
        if (cleanQuery == null && categoryId == null) {
            return medicineRepository.findAll();
        }
        return medicineRepository.searchStaff(cleanQuery, categoryId);
    }

    public List<Medicine> lowStock() {
        return medicineRepository.findByActiveTrue().stream()
                .filter(medicine -> calculateAvailableStock(medicine) <= (medicine.getMinimumStock() != null ? medicine.getMinimumStock() : 10))
                .toList();
    }

    /**
     * Calculates available non-expired stock for a medicine from MySQL.
     * Expired batches (expiryDate < today) are strictly excluded from available quantity.
     */
    public int calculateAvailableStock(Medicine medicine) {
        if (medicine == null) {
            return 0;
        }
        LocalDate today = LocalDate.now();
        if (medicine.getId() != null && medicineBatchRepository != null) {
            List<MedicineBatch> batches = medicineBatchRepository.findByMedicineIdOrderByExpiryDateAsc(medicine.getId());
            if (batches != null && !batches.isEmpty()) {
                return batches.stream()
                        .filter(b -> b.isActive() && b.getQuantity() != null && b.getQuantity() > 0)
                        .filter(b -> b.getExpiryDate() == null || !b.getExpiryDate().isBefore(today))
                        .mapToInt(MedicineBatch::getQuantity)
                        .sum();
            }
        }
        if (medicine.getExpiryDate() != null && medicine.getExpiryDate().isBefore(today)) {
            return 0;
        }
        return medicine.getStockQuantity() != null ? Math.max(0, medicine.getStockQuantity()) : 0;
    }

    /**
     * Calculates the total expired stock quantity for a medicine.
     */
    public int calculateExpiredStock(Medicine medicine) {
        if (medicine == null) {
            return 0;
        }
        LocalDate today = LocalDate.now();
        if (medicine.getId() != null && medicineBatchRepository != null) {
            List<MedicineBatch> batches = medicineBatchRepository.findByMedicineIdOrderByExpiryDateAsc(medicine.getId());
            if (batches != null && !batches.isEmpty()) {
                return batches.stream()
                        .filter(b -> b.getQuantity() != null && b.getQuantity() > 0)
                        .filter(b -> b.getExpiryDate() != null && b.getExpiryDate().isBefore(today))
                        .mapToInt(MedicineBatch::getQuantity)
                        .sum();
            }
        }
        if (medicine.getExpiryDate() != null && medicine.getExpiryDate().isBefore(today)) {
            return medicine.getStockQuantity() != null ? Math.max(0, medicine.getStockQuantity()) : 0;
        }
        return 0;
    }

    /**
     * Evaluates whether a medicine has reached the low-stock threshold and triggers a Gmail email alert
     * if an alert has not already been sent for the current shortage cycle.
     * When stock is restocked above threshold, resets the alert cycle so future shortages notify again.
     */
    @Transactional
    public void evaluateAndTriggerLowStockAlert(Medicine medicine) {
        if (medicine == null || !medicine.isActive()) {
            return;
        }

        int availableStock = calculateAvailableStock(medicine);
        int threshold = medicine.getMinimumStock() != null ? medicine.getMinimumStock() : 10;

        if (availableStock <= threshold) {
            // Medicine is at or below low-stock threshold!
            if (!medicine.isLowStockAlertSent()) {
                String status = availableStock <= 0 ? "OUT OF STOCK" : "LOW STOCK";
                if (stockAlertEmailService != null) {
                    stockAlertEmailService.sendLowStockAlert(medicine, availableStock, threshold, status);
                }
                medicine.setLowStockAlertSent(true);
                medicineRepository.save(medicine);
            }
        } else {
            // Stock is above threshold - reset alert cycle if it was previously sent
            if (medicine.isLowStockAlertSent()) {
                medicine.setLowStockAlertSent(false);
                medicineRepository.save(medicine);
            }
        }
    }

    /**
     * Retrieves all active low-stock alerts from MySQL.
     * Only includes medicines whose non-expired available stock is at or below the reorder threshold.
     */
    @Transactional
    public List<LowStockAlertDto> getLowStockAlerts() {
        LocalDate today = LocalDate.now();
        List<Medicine> medicines = medicineRepository.findByActiveTrue();
        List<LowStockAlertDto> alerts = new ArrayList<>();

        for (Medicine medicine : medicines) {
            int availableStock = calculateAvailableStock(medicine);
            int threshold = medicine.getMinimumStock() != null ? medicine.getMinimumStock() : 10;

            if (availableStock <= threshold) {
                // If an alert hasn't been triggered yet, evaluate and trigger
                if (!medicine.isLowStockAlertSent()) {
                    evaluateAndTriggerLowStockAlert(medicine);
                }

                int totalStock = medicine.getStockQuantity() != null ? medicine.getStockQuantity() : 0;
                int expiredStock = calculateExpiredStock(medicine);
                String status = availableStock <= 0 ? "OUT_OF_STOCK" : "LOW_STOCK";

                // Earliest non-expired expiry date
                List<MedicineBatch> batches = medicineBatchRepository.findByMedicineIdOrderByExpiryDateAsc(medicine.getId());
                LocalDate earliestValid = batches.stream()
                        .filter(b -> b.isActive() && b.getQuantity() != null && b.getQuantity() > 0)
                        .filter(b -> b.getExpiryDate() != null && !b.getExpiryDate().isBefore(today))
                        .map(MedicineBatch::getExpiryDate)
                        .findFirst()
                        .orElse(medicine.getExpiryDate() != null && !medicine.getExpiryDate().isBefore(today) ? medicine.getExpiryDate() : null);

                String categoryName = medicine.getCategory() != null ? medicine.getCategory().getName() : "Uncategorized";

                alerts.add(new LowStockAlertDto(
                        medicine.getId(),
                        medicine.getName(),
                        medicine.getSku(),
                        availableStock,
                        totalStock,
                        threshold,
                        expiredStock,
                        status,
                        categoryName,
                        medicine.getUnitPrice(),
                        earliestValid
                ));
            } else {
                // If stock was increased above threshold, ensure alert state flag is reset
                if (medicine.isLowStockAlertSent()) {
                    medicine.setLowStockAlertSent(false);
                    medicineRepository.save(medicine);
                }
            }
        }

        // Sort by urgency: lowest available stock first
        alerts.sort(Comparator.comparingInt(LowStockAlertDto::availableQuantity));
        return alerts;
    }

        public List<Medicine> expiringSoon(int days) {
        LocalDate today = LocalDate.now();
        LocalDate cutoff = today.plusDays(Math.max(days, 0));
        return medicineRepository.findAll().stream()
            .filter(medicine -> medicine.getExpiryDate() != null
                && !medicine.getExpiryDate().isBefore(today)
                && !medicine.getExpiryDate().isAfter(cutoff))
            .toList();
        }

        public List<Medicine> expired() {
        LocalDate today = LocalDate.now();
        return medicineRepository.findAll().stream()
            .filter(medicine -> medicine.getExpiryDate() != null
                && medicine.getExpiryDate().isBefore(today))
            .toList();
        }

    public Medicine getMedicine(Long id) {
        return medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found: " + id));
    }

    /** All active medicines for the customer shop */
    public List<Medicine> getActiveMedicines() {
        return medicineRepository.findByActiveTrue();
    }

    /** Active medicines filtered by category ID */
    public List<Medicine> getActiveByCategory(Long categoryId) {
        return medicineRepository.findByCategoryIdAndActiveTrue(categoryId);
    }

    /** Active medicines searched by name */
    public List<Medicine> getActiveBySearch(String query) {
        if (query == null || query.isBlank()) return getActiveMedicines();
        return medicineRepository.findByActiveTrueAndNameContainingIgnoreCase(query);
    }

    /** Active medicines searched across name, generic name, category, SKU, and description with optional category filter */
    public List<Medicine> findActiveByQueryAndCategory(String query, Long categoryId) {
        String cleanQuery = (query != null && !query.isBlank()) ? query.trim() : null;
        return medicineRepository.findActiveByQueryAndCategory(cleanQuery, categoryId);
    }

    /** Distinct active categories that actually exist in the database */
    public List<Category> getCategories() {
        List<Category> activeCats = medicineRepository.findDistinctActiveCategories();
        if (activeCats != null && !activeCats.isEmpty()) {
            return activeCats;
        }
        return categoryRepository.findByActiveTrueOrderByNameAsc();
    }

    /** Single active medicine by ID for customer */
    public Medicine getActiveMedicine(Long id) {
        return medicineRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found or unavailable: " + id));
    }

    @Transactional
    public Medicine create(MedicineRequest request) {
        if (request == null) {
            throw new ValidationException("Medicine data is required.");
        }
        if (request.name() == null || request.name().isBlank()) {
            throw new ValidationException("Medicine name is required.");
        }
        if (request.sku() == null || request.sku().isBlank()) {
            throw new ValidationException("SKU is required.");
        }
        if (request.unitPrice() == null || request.unitPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new ValidationException("Unit price must be non-negative.");
        }
        if (request.stockQuantity() != null && request.stockQuantity() < 0) {
            throw new ValidationException("Stock quantity cannot be negative.");
        }
        if (request.minimumStock() != null && request.minimumStock() < 0) {
            throw new ValidationException("Minimum threshold cannot be negative.");
        }

        // Validate SKU uniqueness to prevent duplicate medicines
        medicineRepository.findBySkuIgnoreCase(request.sku().trim()).ifPresent(existing -> {
            throw new ValidationException("A medicine with SKU '" + request.sku().trim() + "' already exists: " + existing.getName());
        });

        Category category = null;
        if (request.categoryId() != null) {
            category = categoryRepository.findById(request.categoryId()).orElse(null);
        }
        String catName = category != null ? category.getName() : "";
        int initialStock = request.stockQuantity() != null ? request.stockQuantity() : 0;
        LocalDate batchExpiry = request.expiryDate() != null ? request.expiryDate() : LocalDate.now().plusYears(1);

        Medicine saved = medicineRepository.save(Medicine.builder()
                .name(request.name().trim())
                .sku(request.sku().trim())
                .stockQuantity(initialStock)
                .minimumStock(request.minimumStock() != null ? request.minimumStock() : 10)
                .unitPrice(request.unitPrice())
                .category(category)
                .description(request.description())
                .expiryDate(batchExpiry)
                .prescriptionRequired(request.prescriptionRequired())
                .active(request.active() == null || request.active())
                .imageUrl(MedicineImages.resolve(request.name(), catName, request.imageUrl()))
                .build());

        // Create initial batch if stock > 0 to maintain Medicine -> Medicine Batches -> Stock Quantity + Expiry Date
        if (initialStock > 0 && medicineBatchRepository != null) {
            MedicineBatch initialBatch = MedicineBatch.builder()
                    .batchNumber("BATCH-001")
                    .medicine(saved)
                    .quantity(initialStock)
                    .initialQuantity(initialStock)
                    .expiryDate(batchExpiry)
                    .supplier("Initial Inventory")
                    .notes("Initial stock batch on medicine registration")
                    .active(true)
                    .build();
            medicineBatchRepository.save(initialBatch);

            if (inventoryTransactionRepository != null) {
                inventoryTransactionRepository.save(InventoryTransaction.builder()
                        .medicine(saved)
                        .type(InventoryTransaction.Type.STOCK_IN)
                        .quantity(initialStock)
                        .previousStock(0)
                        .newStock(initialStock)
                        .reference("Initial stock batch #BATCH-001")
                        .build());
            }
        }

        evaluateAndTriggerLowStockAlert(saved);
        return saved;
    }

    @Transactional
    public Medicine update(Long id, MedicineRequest request) {
        if (request == null) {
            throw new ValidationException("Update request cannot be null.");
        }
        if (request.stockQuantity() != null && request.stockQuantity() < 0) {
            throw new ValidationException("Stock quantity cannot be negative.");
        }
        if (request.minimumStock() != null && request.minimumStock() < 0) {
            throw new ValidationException("Minimum threshold cannot be negative.");
        }
        if (request.unitPrice() != null && request.unitPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new ValidationException("Unit price must be non-negative.");
        }
        Medicine medicine = getMedicine(id);

        if (request.sku() != null && !request.sku().trim().equalsIgnoreCase(medicine.getSku())) {
            medicineRepository.findBySkuIgnoreCase(request.sku().trim()).ifPresent(existing -> {
                if (!existing.getId().equals(id)) {
                    throw new ValidationException("A medicine with SKU '" + request.sku().trim() + "' already exists: " + existing.getName());
                }
            });
        }

        int previousStock = medicine.getStockQuantity() != null ? medicine.getStockQuantity() : 0;
        if (request.name() != null && !request.name().isBlank()) medicine.setName(request.name().trim());
        if (request.sku() != null && !request.sku().isBlank()) medicine.setSku(request.sku().trim());
        if (request.stockQuantity() != null) medicine.setStockQuantity(request.stockQuantity());
        if (request.minimumStock() != null) medicine.setMinimumStock(request.minimumStock());
        if (request.unitPrice() != null) medicine.setUnitPrice(request.unitPrice());
        Category category = null;
        if (request.categoryId() != null) {
            category = categoryRepository.findById(request.categoryId()).orElse(null);
            medicine.setCategory(category);
        }
        if (request.description() != null) medicine.setDescription(request.description());
        if (request.expiryDate() != null) medicine.setExpiryDate(request.expiryDate());
        medicine.setPrescriptionRequired(request.prescriptionRequired());
        if (request.active() != null) medicine.setActive(request.active());
        String catName = medicine.getCategory() != null ? medicine.getCategory().getName() : "";
        medicine.setImageUrl(MedicineImages.resolve(medicine.getName(), catName, request.imageUrl()));
        Medicine saved = medicineRepository.save(medicine);

        int newStock = saved.getStockQuantity() != null ? saved.getStockQuantity() : 0;
        if (inventoryTransactionRepository != null && previousStock != newStock) {
            inventoryTransactionRepository.save(InventoryTransaction.builder()
                    .medicine(saved)
                    .type(InventoryTransaction.Type.ADJUSTMENT)
                    .quantity(newStock - previousStock)
                    .previousStock(previousStock)
                    .newStock(newStock)
                    .reference("Stock update via catalog edit")
                    .build());
        }
        evaluateAndTriggerLowStockAlert(saved);
        return saved;
    }

    @Transactional
    public void deleteMedicine(Long id) {
        if (id == null || id <= 0) {
            throw new ValidationException("Invalid medicine ID.");
        }
        Medicine medicine = getMedicine(id);

        boolean hasOrderItems = orderItemRepository != null && orderItemRepository.existsByMedicineId(id);
        boolean hasPrescriptionItems = prescriptionMedicineRepository != null && prescriptionMedicineRepository.existsByMedicineId(id);

        if (medicine.isActive()) {
            // US13: Safe deactivation / soft delete for active medicines
            medicine.setActive(false);
            medicineRepository.save(medicine);
            if (cartItemRepository != null) {
                cartItemRepository.deleteByMedicineId(id);
            }
            return;
        }

        // US13: If already inactive, check if referenced in orders or prescriptions
        if (hasOrderItems || hasPrescriptionItems) {
            throw new ValidationException("Cannot permanently delete medicine '" + medicine.getName()
                    + "' because it is referenced in existing order or prescription history. It remains safely deactivated.");
        }

        // Unreferenced inactive medicine: safe to remove
        if (cartItemRepository != null) {
            cartItemRepository.deleteByMedicineId(id);
        }
        if (inventoryTransactionRepository != null) {
            inventoryTransactionRepository.deleteByMedicineId(id);
        }
        if (medicineBatchRepository != null) {
            medicineBatchRepository.deleteByMedicineId(id);
        }
        medicineRepository.delete(medicine);
    }

    @Transactional
    public Medicine uploadMedicineImage(Long medicineId, MultipartFile file) {
        Medicine medicine = getMedicine(medicineId);
        if (file == null || file.isEmpty()) {
            throw new ValidationException("Image file is empty.");
        }
        
        String contentType = file.getContentType();
        if (contentType == null || !(contentType.equals("image/jpeg") || contentType.equals("image/png") || contentType.equals("image/webp"))) {
            throw new ValidationException("Unsupported image format. Please use JPG, PNG, or WEBP.");
        }
        
        try {
            String originalFilename = file.getOriginalFilename();
            String extension = "";
            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            }
            
            String newFilename = "med-" + medicineId + "-" + UUID.randomUUID().toString() + extension;
            Path uploadDir = Files.isDirectory(Paths.get("backend", "src", "main", "resources"))
                    ? Paths.get("backend", "src", "main", "resources", "static", "images", "medicines")
                    : Paths.get("src", "main", "resources", "static", "images", "medicines");
            
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }
            
            Path targetLocation = uploadDir.resolve(newFilename);
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
            
            medicine.setImageUrl("/images/medicines/" + newFilename);
            return medicineRepository.save(medicine);
        } catch (IOException ex) {
            throw new RuntimeException("Could not store medicine image. " + ex.getMessage(), ex);
        }
    }

    @Transactional
    public MedicineBatch restock(Long medicineId, RestockRequest request, User performedBy) {
        if (request == null || request.quantity() == null || request.quantity() <= 0) {
            throw new ValidationException("Restock quantity must be greater than zero.");
        }
        if (request.expiryDate() == null) {
            throw new ValidationException("Expiry date is required for restocking.");
        }
        if (request.batchNumber() == null || request.batchNumber().isBlank()) {
            throw new ValidationException("Batch number is required for restocking.");
        }

        Medicine medicine = medicineRepository.findByIdForUpdate(medicineId)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found: " + medicineId));

        int previousStock = medicine.getStockQuantity() != null ? medicine.getStockQuantity() : 0;
        int newStock = previousStock + request.quantity();
        medicine.setStockQuantity(newStock);

        // Update medicine expiry date to earliest upcoming expiry
        if (medicine.getExpiryDate() == null || request.expiryDate().isBefore(medicine.getExpiryDate())) {
            medicine.setExpiryDate(request.expiryDate());
        }
        medicineRepository.save(medicine);

        MedicineBatch batch = MedicineBatch.builder()
                .batchNumber(request.batchNumber().trim())
                .medicine(medicine)
                .quantity(request.quantity())
                .initialQuantity(request.quantity())
                .expiryDate(request.expiryDate())
                .supplier(request.supplier())
                .notes(request.notes())
                .receivedBy(performedBy)
                .active(true)
                .build();
        MedicineBatch savedBatch = medicineBatchRepository.save(batch);

        if (inventoryTransactionRepository != null) {
            String ref = "Restocked Batch #" + request.batchNumber().trim()
                    + (request.supplier() != null && !request.supplier().isBlank() ? " (Supplier: " + request.supplier().trim() + ")" : "");
            inventoryTransactionRepository.save(InventoryTransaction.builder()
                    .medicine(medicine)
                    .type(InventoryTransaction.Type.STOCK_IN)
                    .quantity(request.quantity())
                    .previousStock(previousStock)
                    .newStock(newStock)
                    .performedBy(performedBy)
                    .reference(ref)
                    .build());
        }

        evaluateAndTriggerLowStockAlert(medicine);
        return savedBatch;
    }

    public List<MedicineBatch> getBatches(Long medicineId) {
        return medicineBatchRepository.findByMedicineIdOrderByExpiryDateAsc(medicineId);
    }

    @Transactional(readOnly = true)
    public MedicineDetailsDto getMedicineDetails(Long id) {
        Medicine medicine = getMedicine(id);
        List<MedicineBatchDto> batches = getBatches(id).stream()
                .map(MedicineBatchDto::from)
                .toList();
        return MedicineDetailsDto.of(medicine, batches);
    }

    @Transactional
    public UpdateStockResponse updateStock(Long medicineId, UpdateStockRequest request, User performedBy) {
        if (medicineId == null || medicineId <= 0) {
            throw new ValidationException("Invalid medicine ID.");
        }
        if (request == null || request.quantity() == null) {
            throw new ValidationException("Quantity is required.");
        }
        if (request.quantity() < 0) {
            throw new ValidationException("Stock quantity cannot be negative.");
        }

        Medicine medicine = medicineRepository.findByIdForUpdate(medicineId)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found: " + medicineId));

        int previousMedicineStock = medicine.getStockQuantity() != null ? medicine.getStockQuantity() : 0;
        int previousQuantity = previousMedicineStock;
        int newQuantity = request.quantity();
        final Long reqBatchId = request.batchId();
        Long effectiveBatchId = reqBatchId;
        String batchNumber = null;
        String ref;

        if (reqBatchId != null) {
            MedicineBatch batch = medicineBatchRepository.findById(reqBatchId)
                    .orElseThrow(() -> new ResourceNotFoundException("Batch not found: " + reqBatchId));

            // Strictly verify batch belongs to this medicine (no batch mixing)
            if (batch.getMedicine() == null || !batch.getMedicine().getId().equals(medicineId)) {
                throw new ValidationException("Batch #" + batch.getBatchNumber() + " does not belong to " + medicine.getName() + ".");
            }

            previousQuantity = batch.getQuantity() != null ? batch.getQuantity() : 0;
            batchNumber = batch.getBatchNumber();
            batch.setQuantity(newQuantity);
            if (batch.getInitialQuantity() == null || newQuantity > batch.getInitialQuantity()) {
                batch.setInitialQuantity(newQuantity);
            }
            batch.setActive(newQuantity > 0);
            medicineBatchRepository.save(batch);

            // Recalculate medicine total stock from all active batches
            List<MedicineBatch> allBatches = medicineBatchRepository.findByMedicineIdOrderByExpiryDateAsc(medicineId);
            int totalStock = allBatches.stream()
                    .filter(MedicineBatch::isActive)
                    .mapToInt(b -> b.getQuantity() != null ? b.getQuantity() : 0)
                    .sum();
            medicine.setStockQuantity(totalStock);

            // Synchronize medicine expiry date to earliest upcoming active batch with stock
            LocalDate earliestExpiry = allBatches.stream()
                    .filter(b -> b.isActive() && b.getQuantity() != null && b.getQuantity() > 0 && b.getExpiryDate() != null)
                    .map(MedicineBatch::getExpiryDate)
                    .min(LocalDate::compareTo)
                    .orElse(null);
            if (earliestExpiry != null) {
                medicine.setExpiryDate(earliestExpiry);
            }

            ref = "Stock adjustment for Batch #" + batchNumber + " (was " + previousQuantity + ", now " + newQuantity + ")";
            if (request.reason() != null && !request.reason().isBlank()) {
                ref += " - Reason: " + request.reason().trim();
            }
        } else {
            List<MedicineBatch> activeBatches = medicineBatchRepository
                    .findByMedicineIdAndQuantityGreaterThanAndActiveTrueOrderByExpiryDateAsc(medicineId, 0);

            if (activeBatches.size() == 1) {
                MedicineBatch batch = activeBatches.get(0);
                previousQuantity = batch.getQuantity();
                batchNumber = batch.getBatchNumber();
                effectiveBatchId = batch.getId();
                batch.setQuantity(newQuantity);
                if (batch.getInitialQuantity() == null || newQuantity > batch.getInitialQuantity()) {
                    batch.setInitialQuantity(newQuantity);
                }
                batch.setActive(newQuantity > 0);
                medicineBatchRepository.save(batch);
                medicine.setStockQuantity(newQuantity);
                ref = "Stock adjustment for Batch #" + batchNumber + " (was " + previousQuantity + ", now " + newQuantity + ")";
            } else if (activeBatches.isEmpty()) {
                previousQuantity = previousMedicineStock;
                medicine.setStockQuantity(newQuantity);
                ref = "Stock adjustment for medicine " + medicine.getName() + " (was " + previousMedicineStock + ", now " + newQuantity + ")";
            } else {
                throw new ValidationException("Multiple stock batches exist for " + medicine.getName() + ". Please select a specific batch to update.");
            }

            if (request.reason() != null && !request.reason().isBlank()) {
                ref += " - Reason: " + request.reason().trim();
            }
        }

        medicineRepository.save(medicine);
        evaluateAndTriggerLowStockAlert(medicine);

        // Record the stock change in inventory history
        int stockDiff = medicine.getStockQuantity() - previousMedicineStock;
        if (inventoryTransactionRepository != null) {
            inventoryTransactionRepository.save(InventoryTransaction.builder()
                    .medicine(medicine)
                    .type(InventoryTransaction.Type.ADJUSTMENT)
                    .quantity(stockDiff)
                    .previousStock(previousMedicineStock)
                    .newStock(medicine.getStockQuantity())
                    .performedBy(performedBy)
                    .reference(ref)
                    .build());
        }

        List<MedicineBatchDto> batchesDto = medicineBatchRepository.findByMedicineIdOrderByExpiryDateAsc(medicineId)
                .stream()
                .map(MedicineBatchDto::from)
                .toList();

        return new UpdateStockResponse(
                medicine.getId(),
                medicine.getName(),
                effectiveBatchId,
                batchNumber,
                previousQuantity,
                newQuantity,
                medicine.getStockQuantity(),
                medicine.getStockQuantity() <= 0 ? "OUT_OF_STOCK" : (medicine.getStockQuantity() <= medicine.getMinimumStock() ? "LOW_STOCK" : "IN_STOCK"),
                "Stock quantity successfully updated to " + medicine.getStockQuantity() + " units in MySQL.",
                batchesDto
        );
    }

    @Transactional
    public void deductStock(Long medicineId, int quantity) {
        deductStock(medicineId, quantity, null, null);
    }

    @Transactional
    public void deductStock(Long medicineId, int quantity, User performedBy, String reference) {
        Medicine medicine = medicineRepository.findByIdForUpdate(medicineId)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found: " + medicineId));
        if (quantity <= 0) {
            throw new ValidationException("Dispensed quantity must be positive.");
        }
        LocalDate today = LocalDate.now();
        int availableNonExpired = calculateAvailableStock(medicine);
        if (availableNonExpired < quantity) {
            throw new ValidationException("Insufficient stock: valid (non-expired) stock for " + medicine.getName()
                    + ". Available: " + availableNonExpired + ", Requested: " + quantity);
        }
        int previousStock = medicine.getStockQuantity();
        medicine.setStockQuantity(previousStock - quantity);

        // Deduct from batches using FEFO (First Expired, First Out among valid non-expired batches)
        if (medicineBatchRepository != null) {
            List<MedicineBatch> activeBatches = medicineBatchRepository
                    .findByMedicineIdAndQuantityGreaterThanAndActiveTrueOrderByExpiryDateAsc(medicineId, 0);
            int remainingToDeduct = quantity;
            for (MedicineBatch batch : activeBatches) {
                // Strictly exclude expired batches
                if (batch.getExpiryDate() != null && batch.getExpiryDate().isBefore(today)) {
                    continue;
                }
                if (remainingToDeduct <= 0) break;
                int currentBatchQty = batch.getQuantity();
                if (currentBatchQty <= remainingToDeduct) {
                    batch.setQuantity(0);
                    batch.setActive(false);
                    remainingToDeduct -= currentBatchQty;
                } else {
                    batch.setQuantity(currentBatchQty - remainingToDeduct);
                    remainingToDeduct = 0;
                }
                medicineBatchRepository.save(batch);
            }

            // Update medicine expiry date to next earliest valid active batch
            List<MedicineBatch> remainingBatches = medicineBatchRepository
                    .findByMedicineIdAndQuantityGreaterThanAndActiveTrueOrderByExpiryDateAsc(medicineId, 0);
            LocalDate nextExpiry = remainingBatches.stream()
                    .filter(b -> b.getExpiryDate() == null || !b.getExpiryDate().isBefore(today))
                    .map(MedicineBatch::getExpiryDate)
                    .findFirst()
                    .orElse(null);
            if (nextExpiry != null) {
                medicine.setExpiryDate(nextExpiry);
            }
        }

        medicineRepository.save(medicine);
        evaluateAndTriggerLowStockAlert(medicine);

        if (inventoryTransactionRepository != null) {
            inventoryTransactionRepository.save(InventoryTransaction.builder()
                    .medicine(medicine)
                    .type(InventoryTransaction.Type.DISPENSE)
                    .quantity(-quantity)
                    .previousStock(previousStock)
                    .newStock(medicine.getStockQuantity())
                    .performedBy(performedBy)
                    .reference(reference)
                    .build());
        }
    }

    public List<InventoryTransaction> history() {
        return inventoryTransactionRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public void reserveStock(Long medicineId, int quantity) {
        deductStock(medicineId, quantity);
    }

    @Transactional
    public void restoreStock(Long medicineId, int quantity, User performedBy, String reference) {
        if (quantity <= 0) return;
        Medicine medicine = medicineRepository.findByIdForUpdate(medicineId)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found: " + medicineId));
        int previousStock = medicine.getStockQuantity();
        medicine.setStockQuantity(previousStock + quantity);
        medicineRepository.save(medicine);
        if (inventoryTransactionRepository != null) {
            inventoryTransactionRepository.save(InventoryTransaction.builder()
                    .medicine(medicine)
                    .type(InventoryTransaction.Type.RETURN)
                    .quantity(quantity)
                    .previousStock(previousStock)
                    .newStock(medicine.getStockQuantity())
                    .performedBy(performedBy)
                    .reference(reference)
                    .build());
        }
    }
}
