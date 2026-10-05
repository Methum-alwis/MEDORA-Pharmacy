package com.pharmacy.management.controller;

import com.pharmacy.management.dto.MedicineRequest;
import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.entity.Category;
import com.pharmacy.management.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController {
    private final InventoryService inventoryService;

    @GetMapping
    public List<Medicine> list(@RequestParam(required = false) String query,
                               @RequestParam(required = false) Long category,
                               @RequestParam(required = false, defaultValue = "name") String sort,
                               @RequestParam(required = false, defaultValue = "false") boolean all) {
        if (all) {
            return inventoryService.search(query, category);
        }
        List<Medicine> result = inventoryService.findActiveByQueryAndCategory(query, category);
        return switch (sort) {
            case "price_asc"    -> result.stream().sorted(java.util.Comparator.comparing(Medicine::getUnitPrice)).toList();
            case "price_desc"   -> result.stream().sorted(java.util.Comparator.comparing(Medicine::getUnitPrice).reversed()).toList();
            case "name_desc"    -> result.stream().sorted(java.util.Comparator.comparing(Medicine::getName, String.CASE_INSENSITIVE_ORDER).reversed()).toList();
            case "availability" -> result.stream().sorted(java.util.Comparator.comparing(Medicine::getStockQuantity).reversed()
                    .thenComparing(Medicine::getName, String.CASE_INSENSITIVE_ORDER)).toList();
            default             -> result.stream().sorted(java.util.Comparator.comparing(Medicine::getName, String.CASE_INSENSITIVE_ORDER)).toList();
        };
    }

    @GetMapping("/categories")
    public List<Category> categories() {
        return inventoryService.getCategories();
    }

    @GetMapping("/{id}")
    public Medicine getById(@PathVariable Long id) {
        return inventoryService.getActiveMedicine(id);
    }

    @GetMapping("/{id}/details")
    public com.pharmacy.management.dto.MedicineDetailsDto getDetails(@PathVariable Long id) {
        return inventoryService.getMedicineDetails(id);
    }


    @PostMapping
    @PreAuthorize("hasAnyRole('PHARMACIST', 'ADMIN')")
    public ResponseEntity<Medicine> create(@Valid @RequestBody MedicineRequest request) {
        return ResponseEntity.ok(inventoryService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('PHARMACIST', 'ADMIN')")
    public Medicine update(@PathVariable Long id, @Valid @RequestBody MedicineRequest request) {
        return inventoryService.update(id, request);
    }

    @PostMapping("/{id}/restock")
    @PreAuthorize("hasAnyRole('PHARMACIST', 'ADMIN')")
    public ResponseEntity<com.pharmacy.management.dto.MedicineBatchDto> restock(
            @PathVariable Long id,
            @Valid @RequestBody com.pharmacy.management.dto.RestockRequest request,
            org.springframework.security.core.Authentication authentication) {
        com.pharmacy.management.entity.MedicineBatch batch = inventoryService.restock(id, request, null);
        return ResponseEntity.ok(com.pharmacy.management.dto.MedicineBatchDto.from(batch));
    }

    @GetMapping("/{id}/batches")
    @PreAuthorize("hasAnyRole('PHARMACIST', 'ADMIN')")
    public List<com.pharmacy.management.dto.MedicineBatchDto> getBatches(@PathVariable Long id) {
        return inventoryService.getBatches(id).stream()
                .map(com.pharmacy.management.dto.MedicineBatchDto::from)
                .toList();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('PHARMACIST', 'ADMIN')")
    public ResponseEntity<?> deleteMedicine(@PathVariable Long id) {
        if (id == null || id <= 0) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", "Invalid medicine ID."));
        }
        inventoryService.deleteMedicine(id);
        return ResponseEntity.ok(java.util.Map.of(
                "success", true,
                "message", "Medicine successfully deleted/deactivated from catalog.",
                "id", id
        ));
    }
}
