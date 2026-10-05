package com.pharmacy.management.medicine;

import com.pharmacy.management.dto.MedicineRequest;
import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.exception.ResourceNotFoundException;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.MedicineRepository;
import com.pharmacy.management.service.InventoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    @Mock
    private MedicineRepository medicineRepository;

    @Mock
    private com.pharmacy.management.repository.CartItemRepository cartItemRepository;

    @Mock
    private com.pharmacy.management.repository.MedicineBatchRepository medicineBatchRepository;

    @Mock
    private com.pharmacy.management.repository.InventoryTransactionRepository inventoryTransactionRepository;

    @Mock
    private com.pharmacy.management.repository.CategoryRepository categoryRepository;

    @Mock
    private com.pharmacy.management.service.StockAlertEmailService stockAlertEmailService;

    @InjectMocks
    private InventoryService inventoryService;

    private Medicine testMedicine;

    @BeforeEach
    void setUp() {
        testMedicine = Medicine.builder()
                .id(1L)
                .name("Paracetamol 500mg")
                .sku("PARA-500")
                .stockQuantity(100)
                .minimumStock(20)
                .unitPrice(new BigDecimal("5.50"))
                .active(true)
                .build();
    }

    @Test
    @DisplayName("Should return all medicines when search query is empty")
    void search_emptyQuery_returnsAll() {
        when(medicineRepository.findAll()).thenReturn(List.of(testMedicine));

        List<Medicine> results = inventoryService.search("");

        assertThat(results).hasSize(1);
        assertThat(results.get(0).getName()).isEqualTo("Paracetamol 500mg");
    }

    @Test
    @DisplayName("Should create and save a new medicine")
    void create_validRequest_savesMedicine() {
        MedicineRequest request = new MedicineRequest("Ibuprofen 400mg", "IBU-400", 50, 10, new BigDecimal("8.00"));
        when(medicineRepository.save(any(Medicine.class))).thenAnswer(inv -> inv.getArgument(0));

        Medicine created = inventoryService.create(request);

        assertThat(created.getName()).isEqualTo("Ibuprofen 400mg");
        assertThat(created.getSku()).isEqualTo("IBU-400");
        assertThat(created.getStockQuantity()).isEqualTo(50);
        verify(medicineRepository).save(any(Medicine.class));
    }

    @Test
    @DisplayName("Should update an existing medicine")
    void update_existingMedicine_updatesFields() {
        when(medicineRepository.findById(1L)).thenReturn(Optional.of(testMedicine));
        when(medicineRepository.save(any(Medicine.class))).thenAnswer(inv -> inv.getArgument(0));

        MedicineRequest updateRequest = new MedicineRequest("Paracetamol Extra 500mg", "PARA-500", 120, 25, new BigDecimal("6.00"));
        Medicine updated = inventoryService.update(1L, updateRequest);

        assertThat(updated.getName()).isEqualTo("Paracetamol Extra 500mg");
        assertThat(updated.getStockQuantity()).isEqualTo(120);
        assertThat(updated.getMinimumStock()).isEqualTo(25);
        assertThat(updated.getUnitPrice()).isEqualTo(new BigDecimal("6.00"));
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when updating non-existent medicine")
    void update_nonExistentMedicine_throwsException() {
        when(medicineRepository.findById(99L)).thenReturn(Optional.empty());
        MedicineRequest request = new MedicineRequest("Unknown", "UNK-1", 10, 5, BigDecimal.ONE);

        assertThatThrownBy(() -> inventoryService.update(99L, request))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Medicine not found: 99");
    }

    @Test
    @DisplayName("Should deactivate an existing medicine record and clean cart")
    void deleteMedicine_existingMedicine_deactivatesRecord() {
        when(medicineRepository.findById(1L)).thenReturn(Optional.of(testMedicine));
        when(medicineRepository.save(any(Medicine.class))).thenAnswer(inv -> inv.getArgument(0));

        inventoryService.deleteMedicine(1L);

        assertThat(testMedicine.isActive()).isFalse();
        verify(medicineRepository).save(testMedicine);
        verify(cartItemRepository).deleteByMedicineId(1L);
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when deleting non-existent medicine")
    void deleteMedicine_nonExistent_throwsException() {
        when(medicineRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> inventoryService.deleteMedicine(99L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Medicine not found: 99");
    }

    @Test
    @DisplayName("Should throw ValidationException when deleting with invalid ID")
    void deleteMedicine_invalidId_throwsValidationException() {
        assertThatThrownBy(() -> inventoryService.deleteMedicine(null))
                .isInstanceOf(ValidationException.class);
        assertThatThrownBy(() -> inventoryService.deleteMedicine(0L))
                .isInstanceOf(ValidationException.class);
    }

    @Test
    @DisplayName("Should deduct stock successfully when sufficient quantity available")
    void deductStock_sufficientStock_deductsQuantity() {
        when(medicineRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(testMedicine));
        when(medicineRepository.save(any(Medicine.class))).thenAnswer(inv -> inv.getArgument(0));

        inventoryService.deductStock(1L, 30);

        assertThat(testMedicine.getStockQuantity()).isEqualTo(70);
        verify(medicineRepository).save(testMedicine);
    }

    @Test
    @DisplayName("Should throw ValidationException when deducting more than available stock")
    void deductStock_insufficientStock_throwsValidationException() {
        when(medicineRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(testMedicine));

        assertThatThrownBy(() -> inventoryService.deductStock(1L, 150))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("Insufficient stock");
    }
}
