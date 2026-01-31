package com.example.gstapp.service.report;

import com.example.gstapp.dto.report.*;
import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.customer.Supplier;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.inventory.Inventory;
import com.example.gstapp.model.invoice.Invoice;
import com.example.gstapp.model.invoice.InvoiceItem;
import com.example.gstapp.model.expense.Expense;
import com.example.gstapp.model.bank.Bank;
import com.example.gstapp.model.purchase.Purchase;
import com.example.gstapp.repository.invoice.InvoiceRepository;
import com.example.gstapp.repository.invoice.InvoiceItemRepository;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.customer.SupplierRepository;
import com.example.gstapp.repository.inventory.ItemRepository;
import com.example.gstapp.repository.inventory.InventoryRepository;
import com.example.gstapp.repository.expense.ExpenseRepository;
import com.example.gstapp.repository.bank.BankRepository;
import com.example.gstapp.repository.transaction.PurchaseRepository;
import com.example.gstapp.service.wallet.CommissionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdvancedReportService {

    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository invoiceItemRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;
    private final ItemRepository itemRepository;
    private final InventoryRepository inventoryRepository;
    private final ExpenseRepository expenseRepository;
    private final PurchaseRepository purchaseRepository;
    private final BankRepository bankRepository;
    private final CommissionService commissionService;

    // ==================== AGING REPORTS ====================

    @Transactional(readOnly = true)
    public List<AgingReportDTO> getAgingReport(Long userId, String partyType) {
        log.info("Generating aging report for userId={}, partyType={}", userId, partyType);
        List<AgingReportDTO> agingReports = new ArrayList<>();

        if ("CUSTOMER".equalsIgnoreCase(partyType) || partyType == null) {
            List<Customer> customers = customerRepository.findByUserId(userId);
            for (Customer customer : customers) {
                if (customer.getBalance() != null && customer.getBalance().compareTo(BigDecimal.ZERO) > 0) {
                    AgingReportDTO aging = calculateCustomerAging(customer);
                    if (aging != null) {
                        agingReports.add(aging);
                    }
                }
            }
        }

        if ("SUPPLIER".equalsIgnoreCase(partyType) || partyType == null) {
            List<Supplier> suppliers = supplierRepository.findByUserId(userId);
        for (Supplier supplier : suppliers) {
            BigDecimal supplierBalance = supplier.getOpeningBalance() != null ? supplier.getOpeningBalance() : BigDecimal.ZERO;
            if (supplierBalance.compareTo(BigDecimal.ZERO) > 0) {
                AgingReportDTO aging = calculateSupplierAging(supplier);
                if (aging != null) {
                    agingReports.add(aging);
                }
            }
        }
        }

        return agingReports;
    }

    private AgingReportDTO calculateCustomerAging(Customer customer) {
        List<Invoice> invoices = invoiceRepository.findByCustomer_Id(customer.getId());
        if (invoices.isEmpty()) return null;

        BigDecimal notDue = BigDecimal.ZERO;
        BigDecimal days31to60 = BigDecimal.ZERO;
        BigDecimal days61to90 = BigDecimal.ZERO;
        BigDecimal days91to120 = BigDecimal.ZERO;
        BigDecimal over120Days = BigDecimal.ZERO;
        LocalDate lastTransactionDate = null;
        int invoiceCount = 0;

        LocalDate today = LocalDate.now();
        for (Invoice invoice : invoices) {
            if (invoice.getRemainingAmount() != null && invoice.getRemainingAmount().compareTo(BigDecimal.ZERO) > 0) {
                long daysDiff = ChronoUnit.DAYS.between(invoice.getDate(), today);
                BigDecimal amount = invoice.getRemainingAmount();

                if (daysDiff <= 30) {
                    notDue = notDue.add(amount);
                } else if (daysDiff <= 60) {
                    days31to60 = days31to60.add(amount);
                } else if (daysDiff <= 90) {
                    days61to90 = days61to90.add(amount);
                } else if (daysDiff <= 120) {
                    days91to120 = days91to120.add(amount);
                } else {
                    over120Days = over120Days.add(amount);
                }

                if (lastTransactionDate == null || invoice.getDate().isAfter(lastTransactionDate)) {
                    lastTransactionDate = invoice.getDate();
                }
                invoiceCount++;
            }
        }

        return new AgingReportDTO(
                customer.getName(),
                "CUSTOMER",
                customer.getBalance(),
                notDue, days31to60, days61to90, days91to120, over120Days,
                lastTransactionDate,
                (long) invoiceCount
        );
    }

    private AgingReportDTO calculateSupplierAging(Supplier supplier) {
        // Similar logic for suppliers using Purchase transactions
        BigDecimal totalOutstanding = supplier.getOpeningBalance() != null ? supplier.getOpeningBalance() : BigDecimal.ZERO;
        
        return new AgingReportDTO(
                supplier.getName(),
                "SUPPLIER",
                totalOutstanding,
                BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                LocalDate.now(),
                0L
        );
    }

    // ==================== STOCK VALUATION REPORT ====================

    @Transactional(readOnly = true)
    public List<StockValuationReportDTO> getStockValuationReport(Long userId) {
        log.info("Generating stock valuation report for userId={}", userId);
        List<StockValuationReportDTO> reports = new ArrayList<>();

        List<Item> items = itemRepository.findByUserId(userId);
        for (Item item : items) {
            Inventory inventory = inventoryRepository.findByItemIdAndUser_Id(item.getId(), userId)
                    .orElse(null);

            if (inventory != null && inventory.getCurrentStock() != null && inventory.getCurrentStock() > 0) {
                BigDecimal stockValue = item.getPurchasePrice()
                        .multiply(BigDecimal.valueOf(inventory.getCurrentStock()));
                BigDecimal potentialSaleValue = item.getSalePrice() != null
                        ? item.getSalePrice().multiply(BigDecimal.valueOf(inventory.getCurrentStock()))
                        : BigDecimal.ZERO;
                BigDecimal profitMargin = potentialSaleValue.subtract(stockValue);

                reports.add(new StockValuationReportDTO(
                        item.getId(),
                        item.getName(),
                        item.getCode(),
                        item.getCategory() != null ? item.getCategory().getName() : "Uncategorized",
                        inventory.getCurrentStock(),
                        item.getPurchasePrice(),
                        item.getSalePrice(),
                        stockValue,
                        potentialSaleValue,
                        profitMargin,
                        item.getPrimaryUnit()
                ));
            }
        }

        return reports;
    }

    // ==================== ITEM MOVEMENT REPORT ====================

    @Transactional(readOnly = true)
    public List<ItemMovementReportDTO> getItemMovementReport(Long userId, LocalDate startDate, LocalDate endDate) {
        log.info("Generating item movement report for userId={}, from {} to {}", userId, startDate, endDate);
        List<ItemMovementReportDTO> reports = new ArrayList<>();

        List<Item> items = itemRepository.findByUserId(userId);
        for (Item item : items) {
            Inventory inventory = inventoryRepository.findByItemIdAndUser_Id(item.getId(), userId)
                    .orElse(null);

            if (inventory != null) {
                // Calculate purchases (from Invoice items where item was added)
                Integer purchases = calculatePurchases(userId, startDate, endDate);
                // Calculate sales (from Invoice items where item was sold)
                Integer sales = calculateSales(item.getId(), userId, startDate, endDate);
                // Calculate returns (simplified - can be enhanced)
                int returns = 0;

                Integer openingStock = inventory.getOpeningStock() != null ? inventory.getOpeningStock() : 0;
                Integer closingStock = openingStock + purchases - sales + returns;

                BigDecimal purchaseValue = item.getPurchasePrice()
                        .multiply(BigDecimal.valueOf(purchases));
                BigDecimal saleValue = item.getSalePrice() != null
                        ? item.getSalePrice().multiply(BigDecimal.valueOf(sales))
                        : BigDecimal.ZERO;
                BigDecimal profit = saleValue.subtract(purchaseValue);

                reports.add(new ItemMovementReportDTO(
                        item.getId(),
                        item.getName(),
                        item.getCode(),
                        openingStock,
                        purchases,
                        sales,
                        returns,
                        closingStock,
                        purchaseValue,
                        saleValue,
                        profit,
                        endDate != null ? endDate : LocalDate.now()
                ));
            }
        }

        return reports;
    }

    private Integer calculatePurchases(Long userId, LocalDate startDate, LocalDate endDate) {
        // This is simplified - in real scenario, you'd track purchases separately
        return 0;
    }

    private Integer calculateSales(Long itemId, Long userId, LocalDate startDate, LocalDate endDate) {
        // Handle null dates to avoid PostgreSQL parameter type issues
        LocalDate effectiveStartDate = startDate != null ? startDate : LocalDate.of(1900, 1, 1);
        LocalDate effectiveEndDate = endDate != null ? endDate : LocalDate.of(9999, 12, 31);
        
        // Use InvoiceItemRepository to avoid lazy loading issues
        List<InvoiceItem> invoiceItems = invoiceItemRepository.findByUserIdAndDateRange(userId, effectiveStartDate, effectiveEndDate);
        int totalQuantity = 0;
        for (InvoiceItem item : invoiceItems) {
            if (item.getItem() != null && item.getItem().getId().equals(itemId) 
                    && item.getQuantity() != null) {
                totalQuantity += item.getQuantity().intValue();
            }
        }
        return totalQuantity;
    }

    // ==================== CUSTOMER WISE SALES REPORT ====================

    @Transactional(readOnly = true)
    public List<CustomerWiseSalesReportDTO> getCustomerWiseSalesReport(Long userId, LocalDate startDate, LocalDate endDate) {
        log.info("Generating customer-wise sales report for userId={}", userId);
        List<CustomerWiseSalesReportDTO> reports = new ArrayList<>();

        List<Customer> customers = customerRepository.findByUserId(userId);
        for (Customer customer : customers) {
            List<Invoice> invoices = invoiceRepository.findByCustomer_Id(customer.getId());
            if (invoices.isEmpty()) continue;

            // Filter by date range if provided
            List<Invoice> filteredInvoices = invoices;
            if (startDate != null && endDate != null) {
                filteredInvoices = invoices.stream()
                        .filter(inv -> !inv.getDate().isBefore(startDate) && !inv.getDate().isAfter(endDate))
                        .toList();
            }

            if (filteredInvoices.isEmpty()) continue;

            BigDecimal totalSales = filteredInvoices.stream()
                    .map(Invoice::getGrandTotal)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal totalReceived = filteredInvoices.stream()
                    .map(Invoice::getPaidAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal outstanding = customer.getBalance() != null ? customer.getBalance() : BigDecimal.ZERO;

            LocalDate firstDate = filteredInvoices.stream()
                    .map(Invoice::getDate)
                    .min(LocalDate::compareTo)
                    .orElse(null);

            LocalDate lastDate = filteredInvoices.stream()
                    .map(Invoice::getDate)
                    .max(LocalDate::compareTo)
                    .orElse(null);

            BigDecimal avgTransaction = totalSales.divide(
                    BigDecimal.valueOf(filteredInvoices.size()),
                    2,
                    RoundingMode.HALF_UP
            );

            reports.add(new CustomerWiseSalesReportDTO(
                    customer.getId(),
                    customer.getName(),
                    customer.getPhone(),
                    customer.getEmail(),
                    filteredInvoices.size(),
                    totalSales,
                    totalReceived,
                    outstanding,
                    firstDate,
                    lastDate,
                    avgTransaction
            ));
        }

        return reports;
    }

    // ==================== SUPPLIER WISE PURCHASE REPORT ====================

    @Transactional(readOnly = true)
    public List<SupplierWisePurchaseReportDTO> getSupplierWisePurchaseReport(Long userId, LocalDate startDate, LocalDate endDate) {
        log.info("Generating supplier-wise purchase report for userId={}", userId);
        List<SupplierWisePurchaseReportDTO> reports = new ArrayList<>();

        List<Supplier> suppliers = supplierRepository.findByUserId(userId);
        List<Purchase> purchases = purchaseRepository.findByUserId(userId);

        for (Supplier supplier : suppliers) {
            List<Purchase> supplierPurchases = purchases.stream()
                    .filter(p -> p.getCustomer() != null && p.getCustomer().getName().equals(supplier.getName()))
                    .toList();

            if (supplierPurchases.isEmpty()) continue;

            BigDecimal totalPurchases = supplierPurchases.stream()
                    .map(Purchase::getTotalAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal totalPaid = BigDecimal.ZERO; // Calculate from payment out
            BigDecimal outstanding = supplier.getOpeningBalance() != null ? supplier.getOpeningBalance() : BigDecimal.ZERO;

            LocalDate firstDate = supplierPurchases.stream()
                    .map(Purchase::getPurchaseDate)
                    .min(LocalDate::compareTo)
                    .orElse(null);

            LocalDate lastDate = supplierPurchases.stream()
                    .map(Purchase::getPurchaseDate)
                    .max(LocalDate::compareTo)
                    .orElse(null);

            BigDecimal avgTransaction = totalPurchases.divide(
                    BigDecimal.valueOf(supplierPurchases.size()),
                    2,
                    RoundingMode.HALF_UP
            );

            reports.add(new SupplierWisePurchaseReportDTO(
                    supplier.getId(),
                    supplier.getName(),
                    supplier.getPhone(),
                    supplier.getEmail(),
                    supplierPurchases.size(),
                    totalPurchases,
                    totalPaid,
                    outstanding,
                    firstDate,
                    lastDate,
                    avgTransaction
            ));
        }

        return reports;
    }

    // ==================== TAX REPORT ====================

    @Transactional(readOnly = true)
    public List<TaxReportDTO> getTaxReport(Long userId, LocalDate startDate, LocalDate endDate) {
        log.info("Generating tax report for userId={}", userId);
        Map<String, TaxReportDTO> taxMap = new HashMap<>();

        // Handle null dates to avoid PostgreSQL parameter type issues
        LocalDate effectiveStartDate = startDate != null ? startDate : LocalDate.of(1900, 1, 1);
        LocalDate effectiveEndDate = endDate != null ? endDate : LocalDate.of(9999, 12, 31);

        List<Invoice> invoices = invoiceRepository.findByUserIdAndDateRange(userId, effectiveStartDate, effectiveEndDate);
        for (Invoice invoice : invoices) {
            for (InvoiceItem item : invoice.getItems()) {
                if (item.getItem() != null && item.getItem().getTaxRate() != null) {
                    String taxType = item.getItem().getTaxType() != null ? item.getItem().getTaxType() : "GST";
                    String key = taxType + "_" + item.getItem().getTaxRate();

                    TaxReportDTO existing = taxMap.getOrDefault(key, new TaxReportDTO(
                            taxType,
                            item.getItem().getTaxRate(),
                            BigDecimal.ZERO,
                            BigDecimal.ZERO,
                            0,
                            BigDecimal.ZERO
                    ));

                    BigDecimal itemAmount = item.getPrice().multiply(item.getQuantity());
                    BigDecimal taxAmount = item.getTax() != null ? item.getTax() : BigDecimal.ZERO;

                    existing.setTaxableAmount(existing.getTaxableAmount().add(itemAmount));
                    existing.setTaxAmount(existing.getTaxAmount().add(taxAmount));
                    existing.setTransactionCount(existing.getTransactionCount() + 1);
                    existing.setTotalAmount(existing.getTotalAmount().add(itemAmount.add(taxAmount)));

                    taxMap.put(key, existing);
                }
            }
        }

        return new ArrayList<>(taxMap.values());
    }

    // ==================== COMMISSION REPORT ====================

    @Transactional(readOnly = true)
    public List<CommissionReportDTO> getCommissionReport(Long userId, LocalDate startDate, LocalDate endDate) {
        log.info("Generating commission report for userId={}", userId);
        List<CommissionReportDTO> reports = new ArrayList<>();

        // Handle null dates to avoid PostgreSQL parameter type issues
        LocalDate effectiveStartDate = startDate != null ? startDate : LocalDate.of(1900, 1, 1);
        LocalDate effectiveEndDate = endDate != null ? endDate : LocalDate.of(9999, 12, 31);

        List<Invoice> invoices = invoiceRepository.findByUserIdAndDateRange(userId, effectiveStartDate, effectiveEndDate);
        for (Invoice invoice : invoices) {
            BigDecimal commission = commissionService.calculateCommission(invoice.getGrandTotal());
            BigDecimal commissionRate = commission.divide(invoice.getGrandTotal(), 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100));

            reports.add(new CommissionReportDTO(
                    invoice.getId(),
                    invoice.getInvoiceNumber(),
                    invoice.getDate(),
                    invoice.getGrandTotal(),
                    commissionRate,
                    commission,
                    invoice.getCustomer() != null ? invoice.getCustomer().getName() : "Unknown",
                    invoice.getStatus() != null && invoice.getStatus().equals("CASH")
            ));
        }

        return reports;
    }

    // ==================== EXPENSE CATEGORY REPORT ====================

    @Transactional(readOnly = true)
    public List<ExpenseCategoryReportDTO> getExpenseCategoryReport(Long userId, LocalDate startDate, LocalDate endDate) {
        log.info("Generating expense category report for userId={}", userId);
        Map<String, ExpenseCategoryReportDTO> categoryMap = new HashMap<>();

        List<Expense> expenses = expenseRepository.findByUserId(userId);
        if (expenses == null) {
            expenses = Collections.emptyList();
        }
        if (startDate != null && endDate != null) {
            expenses = expenseRepository.findByUserIdAndExpenseDateBetween(userId, startDate, endDate);
            if (expenses == null) {
                expenses = Collections.emptyList();
            }
        }
        BigDecimal totalExpenses = expenses.stream()
                .map(e -> e.getAmount() != null ? e.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        for (Expense expense : expenses) {
            String category = expense.getCategory() != null ? expense.getCategory() : "Uncategorized";
            
            ExpenseCategoryReportDTO existing = categoryMap.getOrDefault(category, new ExpenseCategoryReportDTO(
                    category, 0, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                    BigDecimal.ZERO, BigDecimal.ZERO
            ));

            existing.setExpenseCount(existing.getExpenseCount() + 1);
            existing.setTotalAmount(existing.getTotalAmount().add(
                    expense.getAmount() != null ? expense.getAmount() : BigDecimal.ZERO));
            existing.setCashAmount(existing.getCashAmount().add(
                    expense.getCash() != null ? expense.getCash() : BigDecimal.ZERO));
            existing.setChequeAmount(existing.getChequeAmount().add(
                    expense.getCheque() != null ? expense.getCheque() : BigDecimal.ZERO));

            categoryMap.put(category, existing);
        }

        // Calculate percentages and averages
        List<ExpenseCategoryReportDTO> reports = new ArrayList<>();
        for (ExpenseCategoryReportDTO dto : categoryMap.values()) {
            if (totalExpenses.compareTo(BigDecimal.ZERO) > 0) {
                dto.setPercentageOfTotal(
                        dto.getTotalAmount().divide(totalExpenses, 4, RoundingMode.HALF_UP)
                                .multiply(BigDecimal.valueOf(100))
                );
            }
            if (dto.getExpenseCount() > 0) {
                dto.setAverageAmount(
                        dto.getTotalAmount().divide(BigDecimal.valueOf(dto.getExpenseCount()), 2, RoundingMode.HALF_UP)
                );
            }
            reports.add(dto);
        }

        return reports;
    }

    // ==================== PAYMENT MODE REPORT ====================

    @Transactional(readOnly = true)
    public List<PaymentModeReportDTO> getPaymentModeReport(Long userId, LocalDate startDate, LocalDate endDate) {
        log.info("Generating payment mode report for userId={}, startDate={}, endDate={}", userId, startDate, endDate);
        Map<String, PaymentModeReportDTO> modeMap = new HashMap<>();

        // Handle null dates to avoid PostgreSQL parameter type issues
        LocalDate effectiveStartDate = startDate != null ? startDate : LocalDate.of(1900, 1, 1);
        LocalDate effectiveEndDate = endDate != null ? endDate : LocalDate.of(9999, 12, 31);

        List<Invoice> invoices = invoiceRepository.findByUserIdAndDateRange(userId, effectiveStartDate, effectiveEndDate);
        if (invoices == null) {
            invoices = Collections.emptyList();
        }
        BigDecimal totalAmount = invoices.stream()
                .map(i -> i.getGrandTotal() != null ? i.getGrandTotal() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        for (Invoice invoice : invoices) {
            String paymentMode = invoice.getStatus() != null ? invoice.getStatus() : "UNKNOWN";
            
            PaymentModeReportDTO existing = modeMap.getOrDefault(paymentMode, new PaymentModeReportDTO(
                    paymentMode, 0, BigDecimal.ZERO, BigDecimal.ZERO
            ));

            existing.setTransactionCount(existing.getTransactionCount() + 1);
            BigDecimal invoiceTotal = invoice.getGrandTotal() != null ? invoice.getGrandTotal() : BigDecimal.ZERO;
            existing.setTotalAmount(existing.getTotalAmount().add(invoiceTotal));

            modeMap.put(paymentMode, existing);
        }

        // Calculate percentages
        List<PaymentModeReportDTO> reports = new ArrayList<>();
        for (PaymentModeReportDTO dto : modeMap.values()) {
            if (totalAmount.compareTo(BigDecimal.ZERO) > 0) {
                dto.setPercentageOfTotal(
                        dto.getTotalAmount().divide(totalAmount, 4, RoundingMode.HALF_UP)
                                .multiply(BigDecimal.valueOf(100))
                );
            }
            reports.add(dto);
        }

        return reports;
    }

    // ==================== CREDIT PERIOD ANALYSIS ====================

    @Transactional(readOnly = true)
    public List<CreditPeriodAnalysisDTO> getCreditPeriodAnalysis(Long userId) {
        log.info("Generating credit period analysis for userId={}", userId);
        List<CreditPeriodAnalysisDTO> reports = new ArrayList<>();

        // Use default dates to get all invoices (avoid PostgreSQL parameter type issues)
        LocalDate effectiveStartDate = LocalDate.of(1900, 1, 1);
        LocalDate effectiveEndDate = LocalDate.of(9999, 12, 31);
        List<Invoice> invoices = invoiceRepository.findByUserIdAndDateRange(userId, effectiveStartDate, effectiveEndDate);
        LocalDate today = LocalDate.now();

        for (Invoice invoice : invoices) {
            if ("CREDIT".equalsIgnoreCase(invoice.getStatus()) && 
                invoice.getRemainingAmount() != null && 
                invoice.getRemainingAmount().compareTo(BigDecimal.ZERO) > 0) {
                
                long daysOverdue = ChronoUnit.DAYS.between(invoice.getDate(), today);
                String status = "CURRENT";
                if (daysOverdue > 90) {
                    status = "CRITICAL";
                } else if (daysOverdue > 30) {
                    status = "OVERDUE";
                }

                reports.add(new CreditPeriodAnalysisDTO(
                        invoice.getCustomer() != null ? invoice.getCustomer().getName() : "Unknown",
                        "CUSTOMER",
                        invoice.getDate(),
                        invoice.getDate().plusDays(30), // Assuming 30 days credit period
                        daysOverdue,
                        invoice.getGrandTotal(),
                        invoice.getRemainingAmount(),
                        status
                ));
            }
        }

        return reports;
    }

    // ==================== TOP SELLING ITEMS REPORT ====================

    @Transactional(readOnly = true)
    public List<TopSellingItemsReportDTO> getTopSellingItemsReport(Long userId, LocalDate startDate, LocalDate endDate, Integer limit) {
        log.info("Generating top selling items report for userId={}, startDate={}, endDate={}", userId, startDate, endDate);
        Map<Long, TopSellingItemsReportDTO> itemMap = new HashMap<>();

        // Handle null dates to avoid PostgreSQL parameter type issues
        LocalDate effectiveStartDate = startDate != null ? startDate : LocalDate.of(1900, 1, 1);
        LocalDate effectiveEndDate = endDate != null ? endDate : LocalDate.of(9999, 12, 31);

        // Use InvoiceItemRepository to fetch items directly (avoids lazy loading issues)
        List<InvoiceItem> invoiceItems = invoiceItemRepository.findByUserIdAndDateRange(userId, effectiveStartDate, effectiveEndDate);
        if (invoiceItems == null) {
            invoiceItems = Collections.emptyList();
        }
        
        for (InvoiceItem item : invoiceItems) {
            if (item.getItem() != null && item.getQuantity() != null && item.getPrice() != null) {
                Long itemId = item.getItem().getId();
                TopSellingItemsReportDTO existing = itemMap.getOrDefault(itemId, new TopSellingItemsReportDTO(
                        itemId,
                        item.getItem().getName(),
                        item.getItem().getCode() != null ? item.getItem().getCode() : "",
                        0,
                        BigDecimal.ZERO,
                        BigDecimal.ZERO,
                        0,
                        BigDecimal.ZERO,
                        null
                ));

                existing.setTotalQuantitySold(existing.getTotalQuantitySold() + item.getQuantity().intValue());
                BigDecimal itemTotal = item.getPrice().multiply(item.getQuantity());
                existing.setTotalSaleValue(existing.getTotalSaleValue().add(itemTotal));
                existing.setTransactionCount(existing.getTransactionCount() + 1);

                itemMap.put(itemId, existing);
            }
        }

        // Calculate averages and profit margins
        List<TopSellingItemsReportDTO> reports = new ArrayList<>();
        for (TopSellingItemsReportDTO dto : itemMap.values()) {
            if (dto.getTotalQuantitySold() > 0) {
                dto.setAverageSalePrice(
                        dto.getTotalSaleValue().divide(BigDecimal.valueOf(dto.getTotalQuantitySold()), 2, RoundingMode.HALF_UP)
                );
            }
            // Calculate profit margin (simplified)
            dto.setProfitMargin(dto.getTotalSaleValue().multiply(BigDecimal.valueOf(0.2))); // 20% margin assumption
            reports.add(dto);
        }

        // Sort by total sale value and add rank
        reports.sort((a, b) -> b.getTotalSaleValue().compareTo(a.getTotalSaleValue()));
        for (int i = 0; i < reports.size(); i++) {
            reports.get(i).setRank(i + 1);
        }

        // Apply limit
        if (limit != null && limit > 0) {
            reports = reports.stream().limit(limit).collect(Collectors.toList());
        }

        return reports;
    }

    // ==================== SLOW MOVING ITEMS REPORT ====================

    @Transactional(readOnly = true)
    public List<SlowMovingItemsReportDTO> getSlowMovingItemsReport(Long userId, LocalDate startDate, LocalDate endDate) {
        log.info("Generating slow moving items report for userId={}, startDate={}, endDate={}", userId, startDate, endDate);
        List<SlowMovingItemsReportDTO> reports = new ArrayList<>();

        List<Item> items = itemRepository.findByUserId(userId);
        LocalDate today = LocalDate.now();
        
        // Set default date range if not provided (last 90 days)
        if (startDate == null) {
            startDate = today.minusDays(90);
        }
        if (endDate == null) {
            endDate = today;
        }

        for (Item item : items) {
            Inventory inventory = inventoryRepository.findByItemIdAndUser_Id(item.getId(), userId)
                    .orElse(null);

            if (inventory != null && inventory.getCurrentStock() != null && inventory.getCurrentStock() > 0) {
                // Calculate quantity sold in period
                Integer quantitySold = calculateSales(item.getId(), userId, startDate, endDate);
                
                // Find last sale date (simplified - would need proper tracking)
                long daysSinceLastSale = ChronoUnit.DAYS.between(startDate, today);

                String status = "NORMAL";
                if (daysSinceLastSale > 180) {
                    status = "OBSOLETE";
                } else if (daysSinceLastSale > 90) {
                    status = "NON_MOVING";
                } else if (inventory.getCurrentStock() > 0 && quantitySold < inventory.getCurrentStock() / 2) {
                    status = "SLOW_MOVING";
                }

                BigDecimal purchasePrice = item.getPurchasePrice() != null ? item.getPurchasePrice() : BigDecimal.ZERO;
                BigDecimal stockValue = purchasePrice
                        .multiply(BigDecimal.valueOf(inventory.getCurrentStock()));

                reports.add(new SlowMovingItemsReportDTO(
                        item.getId(),
                        item.getName(),
                        item.getCode(),
                        inventory.getCurrentStock(),
                        quantitySold,
                        stockValue,
                        startDate,
                        daysSinceLastSale,
                        status
                ));
            }
        }

        return reports;
    }

    // ==================== STOCK SUMMARY BY CATEGORY ====================

    @Transactional(readOnly = true)
    public List<StockSummaryByCategoryDTO> getStockSummaryByCategory(Long userId) {
        log.info("Generating stock summary by category for userId={}", userId);
        Map<String, StockSummaryByCategoryDTO> categoryMap = new HashMap<>();

        List<Item> items = itemRepository.findByUserId(userId);
        for (Item item : items) {
            String categoryName = item.getCategory() != null ? item.getCategory().getName() : "Uncategorized";
            Inventory inventory = inventoryRepository.findByItemIdAndUser_Id(item.getId(), userId)
                    .orElse(null);

            if (inventory != null) {
                StockSummaryByCategoryDTO existing = categoryMap.getOrDefault(categoryName, new StockSummaryByCategoryDTO(
                        categoryName, 0, 0, BigDecimal.ZERO, BigDecimal.ZERO, 0, 0
                ));

                existing.setItemCount(existing.getItemCount() + 1);
                if (inventory.getCurrentStock() != null) {
                    existing.setTotalStock(existing.getTotalStock() + inventory.getCurrentStock());
                    BigDecimal itemValue = item.getPurchasePrice()
                            .multiply(BigDecimal.valueOf(inventory.getCurrentStock()));
                    existing.setTotalStockValue(existing.getTotalStockValue().add(itemValue));

                    if (inventory.isLowStock()) {
                        existing.setLowStockItems(existing.getLowStockItems() + 1);
                    }
                    if (inventory.getCurrentStock() == 0) {
                        existing.setOutOfStockItems(existing.getOutOfStockItems() + 1);
                    }
                }

                categoryMap.put(categoryName, existing);
            }
        }

        // Calculate averages
        List<StockSummaryByCategoryDTO> reports = new ArrayList<>();
        for (StockSummaryByCategoryDTO dto : categoryMap.values()) {
            if (dto.getItemCount() > 0) {
                dto.setAverageStockValue(
                        dto.getTotalStockValue().divide(BigDecimal.valueOf(dto.getItemCount()), 2, RoundingMode.HALF_UP)
                );
            }
            reports.add(dto);
        }

        return reports;
    }

    // ==================== SALES COMPARISON REPORT ====================

    @Transactional(readOnly = true)
    public List<SalesComparisonReportDTO> getSalesComparisonReport(Long userId, List<String> periods) {
        log.info("Generating sales comparison report for userId={}", userId);
        List<SalesComparisonReportDTO> reports = new ArrayList<>();

        // This is simplified - in real scenario, you'd parse periods and get data for each
        // For now, we'll generate monthly comparison
        LocalDate today = LocalDate.now();
        for (int i = 0; i < 6; i++) {
            LocalDate monthStart = today.minusMonths(i).withDayOfMonth(1);
            LocalDate monthEnd = monthStart.plusMonths(1).minusDays(1);

            List<Invoice> invoices = invoiceRepository.findByUserIdAndDateRange(userId, monthStart, monthEnd);
            if (invoices == null) {
                invoices = Collections.emptyList();
            }
            
            BigDecimal totalSales = invoices.stream()
                    .map(inv -> inv.getGrandTotal() != null ? inv.getGrandTotal() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal totalReceived = invoices.stream()
                    .map(inv -> inv.getPaidAmount() != null ? inv.getPaidAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal outstanding = invoices.stream()
                    .map(inv -> inv.getRemainingAmount() != null ? inv.getRemainingAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal avgTransaction = invoices.isEmpty() ? BigDecimal.ZERO :
                    totalSales.divide(BigDecimal.valueOf(invoices.size()), 2, RoundingMode.HALF_UP);

            // Calculate growth (compared to previous month)
            BigDecimal growth = BigDecimal.ZERO;
            if (i > 0) {
                LocalDate prevMonthStart = today.minusMonths(i - 1).withDayOfMonth(1);
                LocalDate prevMonthEnd = prevMonthStart.plusMonths(1).minusDays(1);
                List<Invoice> prevInvoices = invoiceRepository.findByUserIdAndDateRange(userId, prevMonthStart, prevMonthEnd);
                if (prevInvoices == null) {
                    prevInvoices = Collections.emptyList();
                }
                BigDecimal prevSales = prevInvoices.stream()
                        .map(inv -> inv.getGrandTotal() != null ? inv.getGrandTotal() : BigDecimal.ZERO)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

                if (prevSales.compareTo(BigDecimal.ZERO) > 0) {
                    growth = totalSales.subtract(prevSales)
                            .divide(prevSales, 4, RoundingMode.HALF_UP)
                            .multiply(BigDecimal.valueOf(100));
                }
            }

            String periodName = monthStart.getMonth().toString() + " " + monthStart.getYear();
            reports.add(new SalesComparisonReportDTO(
                    periodName,
                    invoices.size(),
                    totalSales,
                    totalReceived,
                    outstanding,
                    growth,
                    avgTransaction
            ));
        }

        return reports;
    }

    // ==================== MARGIN ANALYSIS REPORT ====================

    @Transactional(readOnly = true)
    public List<MarginAnalysisReportDTO> getMarginAnalysisReport(Long userId, LocalDate startDate, LocalDate endDate) {
        log.info("Generating margin analysis report for userId={}, startDate={}, endDate={}", userId, startDate, endDate);
        Map<Long, MarginAnalysisReportDTO> itemMap = new HashMap<>();

        // Handle null dates to avoid PostgreSQL parameter type issues
        LocalDate effectiveStartDate = startDate != null ? startDate : LocalDate.of(1900, 1, 1);
        LocalDate effectiveEndDate = endDate != null ? endDate : LocalDate.of(9999, 12, 31);

        // Use InvoiceItemRepository to fetch items directly (avoids lazy loading issues)
        List<InvoiceItem> invoiceItems = invoiceItemRepository.findByUserIdAndDateRange(userId, effectiveStartDate, effectiveEndDate);
        if (invoiceItems == null) {
            invoiceItems = Collections.emptyList();
        }
        
        for (InvoiceItem item : invoiceItems) {
            if (item.getItem() != null && item.getQuantity() != null && item.getPrice() != null) {
                Long itemId = item.getItem().getId();
                BigDecimal purchasePrice = item.getItem().getPurchasePrice() != null 
                        ? item.getItem().getPurchasePrice() : BigDecimal.ZERO;
                BigDecimal salePrice = item.getItem().getSalePrice() != null 
                        ? item.getItem().getSalePrice() : BigDecimal.ZERO;
                
                MarginAnalysisReportDTO existing = itemMap.getOrDefault(itemId, new MarginAnalysisReportDTO(
                        itemId,
                        item.getItem().getName(),
                        item.getItem().getCode() != null ? item.getItem().getCode() : "",
                        purchasePrice,
                        salePrice,
                        BigDecimal.ZERO,
                        BigDecimal.ZERO,
                        0,
                        BigDecimal.ZERO,
                        item.getItem().getCategory() != null ? item.getItem().getCategory().getName() : "Uncategorized"
                ));

                BigDecimal marginAmount = salePrice.subtract(purchasePrice);
                BigDecimal marginPercent = purchasePrice.compareTo(BigDecimal.ZERO) > 0
                        ? marginAmount.divide(purchasePrice, 4, RoundingMode.HALF_UP)
                                .multiply(BigDecimal.valueOf(100))
                        : BigDecimal.ZERO;

                existing.setMarginAmount(marginAmount);
                existing.setMarginPercentage(marginPercent);
                existing.setQuantitySold(existing.getQuantitySold() + item.getQuantity().intValue());
                existing.setTotalMargin(existing.getTotalMargin()
                        .add(marginAmount.multiply(item.getQuantity())));

                itemMap.put(itemId, existing);
            }
        }

        return new ArrayList<>(itemMap.values());
    }

    // ==================== CASH FLOW REPORT ====================

    @Transactional(readOnly = true)
    public List<CashFlowReportDTO> getCashFlowReport(Long userId, LocalDate startDate, LocalDate endDate) {
        log.info("Generating cash flow report for userId={}", userId);
        List<CashFlowReportDTO> reports = new ArrayList<>();

        // Handle null dates to avoid PostgreSQL parameter type issues
        LocalDate effectiveStartDate = startDate != null ? startDate : LocalDate.of(1900, 1, 1);
        LocalDate effectiveEndDate = endDate != null ? endDate : LocalDate.of(9999, 12, 31);

        List<Invoice> invoices = invoiceRepository.findByUserIdAndDateRange(userId, effectiveStartDate, effectiveEndDate);
        List<Expense> expenses = expenseRepository.findByUserId(userId);
        // Payment transactions can be included here if needed for more accurate cash flow

        Map<LocalDate, CashFlowReportDTO> dailyMap = new HashMap<>();
        BigDecimal runningBalance = BigDecimal.ZERO;

        // Process invoices (cash in)
        for (Invoice invoice : invoices) {
            CashFlowReportDTO dto = dailyMap.getOrDefault(invoice.getDate(), new CashFlowReportDTO(
                    invoice.getDate(), BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, ""
            ));
            dto.setCashIn(dto.getCashIn().add(invoice.getPaidAmount()));
            dailyMap.put(invoice.getDate(), dto);
        }

        // Process expenses (cash out)
        for (Expense expense : expenses) {
            if (expense.getExpenseDate() != null &&
                expense.getExpenseDate().isAfter(effectiveStartDate.minusDays(1)) && 
                expense.getExpenseDate().isBefore(effectiveEndDate.plusDays(1))) {
                CashFlowReportDTO dto = dailyMap.getOrDefault(expense.getExpenseDate(), new CashFlowReportDTO(
                        expense.getExpenseDate(), BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, ""
                ));
                dto.setCashOut(dto.getCashOut().add(expense.getAmount()));
                dailyMap.put(expense.getExpenseDate(), dto);
            }
        }

        // Sort by date and calculate running balance
        List<LocalDate> sortedDates = new ArrayList<>(dailyMap.keySet());
        sortedDates.sort(LocalDate::compareTo);

        for (LocalDate date : sortedDates) {
            CashFlowReportDTO dto = dailyMap.get(date);
            dto.setOpeningBalance(runningBalance);
            dto.setClosingBalance(runningBalance.add(dto.getCashIn()).subtract(dto.getCashOut()));
            runningBalance = dto.getClosingBalance();
            dto.setDescription("Daily cash flow");
            reports.add(dto);
        }

        return reports;
    }

    // ==================== BANK RECONCILIATION REPORT ====================

    @Transactional(readOnly = true)
    public List<BankReconciliationReportDTO> getBankReconciliationReport(Long userId, LocalDate statementDate) {
        log.info("Generating bank reconciliation report for userId={}", userId);
        List<BankReconciliationReportDTO> reports = new ArrayList<>();

        // Note: Bank model doesn't have userId field - you may need to add it or filter differently
        List<Bank> banks = bankRepository.findAll();
        for (Bank bank : banks) {
            // Get account number from BankDetails
            String accountNumber = "N/A";
            if (bank.getBankDetails() != null && !bank.getBankDetails().isEmpty()) {
                accountNumber = bank.getBankDetails().get(0).getAccountNo();
            }
            
            // This is simplified - in real scenario, you'd have bank statement data
            BigDecimal bankBalance = BigDecimal.ZERO; // From bank statement
            BigDecimal bookBalance = bank.getOpeningBalance() != null ? bank.getOpeningBalance() : BigDecimal.ZERO; // From your records
            BigDecimal difference = bankBalance.subtract(bookBalance);
            BigDecimal depositsInTransit = BigDecimal.ZERO;
            BigDecimal outstandingCheques = BigDecimal.ZERO;
            BigDecimal adjustedBalance = bookBalance.add(depositsInTransit).subtract(outstandingCheques);

            reports.add(new BankReconciliationReportDTO(
                    bank.getId(),
                    bank.getBankName(),
                    accountNumber,
                    statementDate != null ? statementDate : LocalDate.now(),
                    bankBalance,
                    bookBalance,
                    difference,
                    depositsInTransit,
                    outstandingCheques,
                    adjustedBalance
            ));
        }

        return reports;
    }
}

