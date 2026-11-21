package com.pharmacy.management.service;

import com.pharmacy.management.dto.*;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReportService {
    private final InvoiceRepository invoiceRepository;
    private final OrderRepository orderRepository;
    private final MedicineRepository medicineRepository;
    private final PaymentRepository paymentRepository;
    private final MedicineBatchRepository medicineBatchRepository;
    private final InventoryTransactionRepository inventoryTransactionRepository;

    public DashboardStats dashboard() {
        LocalDate today = LocalDate.now();
        LocalDateTime from = today.atStartOfDay();
        LocalDateTime to = today.plusDays(1).atStartOfDay();
        List<Medicine> medicines = medicineRepository.findAll();
        long lowStock = medicines.stream().filter(m -> m.getStockQuantity() <= m.getMinimumStock()).count();
        long pending = orderRepository.findByStatusOrderByCreatedAtDesc(Order.Status.PENDING).size();
        long unpaid = invoiceRepository.findAll().stream().filter(i -> i.getStatus() != Invoice.Status.PAID && i.getStatus() != Invoice.Status.VOID).count();
        return new DashboardStats(invoiceRepository.sumPaidBetween(from, to, Invoice.Status.VOID), invoiceRepository.sumTotalBetween(from, to, Invoice.Status.VOID), lowStock, pending, unpaid);
    }

    public SalesReport sales(LocalDate fromDate, LocalDate toDate) {
        LocalDateTime from = fromDate.atStartOfDay();
        LocalDateTime to = toDate.plusDays(1).atStartOfDay();
        long days = Math.max(1, toDate.toEpochDay() - fromDate.toEpochDay() + 1);
        LocalDate previousFromDate = fromDate.minusDays(days);
        LocalDate previousToDate = fromDate.minusDays(1);

        BigDecimal collected = invoiceRepository.sumPaidBetween(from, to, Invoice.Status.VOID);
        BigDecimal previous = invoiceRepository.sumPaidBetween(previousFromDate.atStartOfDay(), previousToDate.plusDays(1).atStartOfDay(), Invoice.Status.VOID);
        BigDecimal change = previous.compareTo(BigDecimal.ZERO) == 0
                ? (collected.compareTo(BigDecimal.ZERO) == 0 ? BigDecimal.ZERO : new BigDecimal("100"))
                : collected.subtract(previous).multiply(new BigDecimal("100")).divide(previous, 2, RoundingMode.HALF_UP);

        List<Invoice> invoicesInPeriod = invoiceRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(from, to);
        long invoiceCount = invoicesInPeriod.size();

        // Calculate distinct orders count
        long ordersCount = invoicesInPeriod.stream()
                .filter(inv -> inv.getOrder() != null)
                .map(inv -> inv.getOrder().getId())
                .distinct()
                .count();

        // Query payments in period for method breakdowns
        List<Payment> paymentsInPeriod = paymentRepository.findByPaidAtBetweenAndStatus(from, to, Payment.Status.PAID);

        BigDecimal cashTotal = BigDecimal.ZERO;
        long cashCount = 0;
        BigDecimal cardTotal = BigDecimal.ZERO;
        long cardCount = 0;

        for (Payment p : paymentsInPeriod) {
            if (p.getMethod() == Payment.Method.CASH) {
                cashTotal = cashTotal.add(p.getAmount());
                cashCount++;
            } else if (p.getMethod() == Payment.Method.CARD) {
                cardTotal = cardTotal.add(p.getAmount());
                cardCount++;
            }
        }

        return new SalesReport(
                fromDate,
                toDate,
                invoiceRepository.sumTotalBetween(from, to, Invoice.Status.VOID),
                collected,
                invoiceCount,
                previous,
                change,
                ordersCount,
                cashTotal.setScale(2, RoundingMode.HALF_UP),
                cashCount,
                cardTotal.setScale(2, RoundingMode.HALF_UP),
                cardCount
        );
    }

    public List<Invoice> salesHistory(LocalDate fromDate, LocalDate toDate) {
        return invoiceRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(fromDate.atStartOfDay(), toDate.plusDays(1).atStartOfDay());
    }

    public List<Medicine> inventoryReport() {
        return medicineRepository.findAll();
    }

    public List<InventoryReportItemDto> inventoryReportDetailed() {
        List<Medicine> medicines = medicineRepository.findAll();
        LocalDate today = LocalDate.now();
        List<InventoryReportItemDto> reportItems = new ArrayList<>();

        for (Medicine m : medicines) {
            List<MedicineBatch> batches = medicineBatchRepository.findByMedicineOrderByExpiryDateAsc(m);
            List<InventoryReportItemDto.BatchItemDto> batchDtos = new ArrayList<>();
            int totalPhysical = 0;
            int availableNonExpired = 0;
            boolean hasExpired = false;

            if (batches.isEmpty()) {
                totalPhysical = m.getStockQuantity() != null ? m.getStockQuantity() : 0;
                boolean isExp = m.getExpiryDate() != null && m.getExpiryDate().isBefore(today);
                if (isExp) {
                    hasExpired = true;
                    availableNonExpired = 0;
                } else {
                    availableNonExpired = totalPhysical;
                }
            } else {
                for (MedicineBatch b : batches) {
                    boolean isExp = b.getExpiryDate() != null && b.getExpiryDate().isBefore(today);
                    int qty = b.getQuantity() != null ? b.getQuantity() : 0;
                    totalPhysical += qty;
                    if (isExp) {
                        if (qty > 0) hasExpired = true;
                    } else if (b.isActive()) {
                        availableNonExpired += qty;
                    }
                    batchDtos.add(new InventoryReportItemDto.BatchItemDto(
                            b.getId(),
                            b.getBatchNumber(),
                            qty,
                            b.getExpiryDate(),
                            isExp,
                            b.getSupplier()
                    ));
                }
            }

            int minStock = m.getMinimumStock() != null ? m.getMinimumStock() : 10;
            boolean lowStock = availableNonExpired <= minStock;

            reportItems.add(new InventoryReportItemDto(
                    m.getId(),
                    m.getName(),
                    m.getSku(),
                    m.getCategory() != null ? m.getCategory().getName() : "-",
                    totalPhysical,
                    availableNonExpired,
                    minStock,
                    lowStock,
                    hasExpired,
                    batchDtos
            ));
        }

        return reportItems;
    }

    public List<InventoryReportItemDto> expiredInventoryReport() {
        return inventoryReportDetailed().stream()
                .filter(InventoryReportItemDto::expired)
                .collect(Collectors.toList());
    }

    public List<StockMovementDto> stockMovements(Long medicineId) {
        List<InventoryTransaction> txs;
        if (medicineId != null && medicineId > 0) {
            txs = inventoryTransactionRepository.findByMedicineIdOrderByCreatedAtDesc(medicineId);
        } else {
            txs = inventoryTransactionRepository.findAllByOrderByCreatedAtDesc();
        }

        return txs.stream().map(t -> new StockMovementDto(
                t.getId(),
                t.getMedicine().getId(),
                t.getMedicine().getName(),
                t.getType(),
                t.getQuantity(),
                t.getPreviousStock(),
                t.getNewStock(),
                t.getReference() != null ? t.getReference() : "-",
                t.getPerformedBy() != null ? (t.getPerformedBy().getFullName() != null ? t.getPerformedBy().getFullName() : t.getPerformedBy().getUsername()) : "System",
                t.getCreatedAt()
        )).collect(Collectors.toList());
    }

    public SalesReport period(String period) {
        LocalDate today = LocalDate.now();
        if ("month".equalsIgnoreCase(period)) return sales(today.withDayOfMonth(1), today);
        if ("week".equalsIgnoreCase(period)) return sales(today.with(DayOfWeek.MONDAY), today);
        return sales(today, today);
    }
}
