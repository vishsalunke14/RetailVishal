package com.example.gstapp.service.invoice;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Date;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import com.example.gstapp.config.EmiCheckClient;
import com.example.gstapp.config.WalletDeductionClient;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


import com.example.gstapp.dto.invoice.InvoiceItemRequest;
import com.example.gstapp.dto.invoice.InvoiceRequest;
import com.example.gstapp.dto.invoice.InvoiceResponse;
import com.example.gstapp.dto.wallet.CommissionDeductionRequest;
import com.example.gstapp.dto.wallet.CommissionDeductionResponse;
import com.example.gstapp.dto.wallet.PendingEmiCheckResponse;
import com.example.gstapp.mapper.InvoiceMapper;
import com.example.gstapp.model.wallet.BussinessWallet;
import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.invoice.Invoice;
import com.example.gstapp.model.invoice.InvoiceItem;
import com.example.gstapp.model.inventory.Inventory;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.enums.InvoiceStatus;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.inventory.InventoryRepository;
import com.example.gstapp.repository.invoice.InvoiceItemRepository;
import com.example.gstapp.repository.invoice.InvoiceRepository;
import com.example.gstapp.repository.inventory.ItemRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import com.example.gstapp.service.accounting.GstService;
import com.example.gstapp.service.customer.CustomerSupplierService;
import com.example.gstapp.service.wallet.BusinessWalletService;
import com.example.gstapp.service.wallet.CommissionService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository invoiceItemRepository;
    private final UserRepository userRepository;
    private final ItemRepository itemRepository;
    private final InventoryRepository inventoryRepository;
    private final GstService gstService;
    private final CustomerSupplierService customerSupplierService;
    private final CustomerRepository customerRepository;
    private final BusinessWalletService businessWalletService;
    private final CommissionService commissionService;
    private final WalletDeductionClient walletDeductionClient;
    private final EmiCheckClient emiCheckClient;

    @Transactional
    public InvoiceResponse createInvoice(InvoiceRequest req) {
        log.info("Creating invoice for user: {}", req.getUserId());

        // 0️⃣ FIRST PRIORITY: Check and deduct pending EMI (if any)
        checkAndDeductPendingEmi(req.getUserId());

        // 1️⃣ Fetch User
        User user = fetchUser(req.getUserId());

        // 2️⃣ Determine invoice status
        InvoiceStatus status = determineInvoiceStatus(req.getStatus());

        // 3️⃣ Create and save invoice entity
        Invoice invoice = createInvoiceEntity(req, user, status);
        Invoice saved = invoiceRepository.save(invoice);
        log.debug("Invoice created with ID: {} and number: {}", saved.getId(), saved.getInvoiceNumber());

        // 4️⃣ Handle customer
        Customer customer = handleCustomer(req, status, saved);

        // 5️⃣ Process invoice items
        Set<String> zeroStockItems = new LinkedHashSet<>();
        Map<Long, Inventory> inventoryCache = new ConcurrentHashMap<>();
        processInvoiceItems(req, user, saved, zeroStockItems, inventoryCache);

        // 6️⃣ Calculate totals and apply commission
        calculateAndApplyTotals(req, saved, customer);

        // 7️⃣ Handle payment amounts
        handlePaymentAmounts(saved, req, status);

        // 8️⃣ Save final invoice
        saved = invoiceRepository.save(saved);

        // 9️⃣ Update customer balance
        updateCustomerBalance(saved);

        // 🔟 Deduct loan from business wallet
        deductLoanFromWallet(saved, req.getUserId(), zeroStockItems);

        // 1️⃣1️⃣ Deduct commission from user's personal wallet (MANDATORY)
        deductCommissionFromPersonalWallet(saved, req.getUserId());

        log.info("Invoice created successfully: ID={}, Number={}, Total={}",
                saved.getId(), saved.getInvoiceNumber(), saved.getGrandTotal());
        return buildInvoiceResponse(saved, zeroStockItems);
    }

    // ==================== Helper Methods ====================

    /**
     * NEW METHOD: Check if user has pending/overdue EMI
     * If EMI is due:
     *   - If balance sufficient → Auto-deduct EMI
     *   - If balance insufficient → Block invoice generation
     */
    private void checkAndDeductPendingEmi(Long userId) {
        try {
            log.info("Checking for pending EMI before invoice generation: userId={}", userId);

            PendingEmiCheckResponse emiCheck = emiCheckClient.checkPendingEmi(userId);

            if (!emiCheck.isCanProceed()) {
                // EMI is due but insufficient balance - BLOCK invoice generation
                log.error("Blocking invoice generation: {}", emiCheck.getMessage());
                throw new RuntimeException(emiCheck.getMessage());
            }

            if (emiCheck.isHasPendingEmi() && emiCheck.isEmiDeducted()) {
                // EMI was auto-deducted
                log.info("EMI auto-deducted before invoice generation: amount={}, newBalance={}",
                        emiCheck.getEmiAmount(), emiCheck.getNewBalance());
            }

        } catch (feign.FeignException e) {

            if (e.status() == 402) {
                // 402 Payment Required - EMI pending / insufficient wallet balance
                log.error("EMI payment required before invoice generation");
                throw new RuntimeException(
                        "EMI payment is due. Please top up your wallet to pay EMI before creating invoices."
                );
            }

            log.error("Error checking pending EMI: {}", e.getMessage(), e);
            throw new RuntimeException("Unable to verify EMI status. Please try again later.");
        }

    }

    private User fetchUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    private InvoiceStatus determineInvoiceStatus(String statusStr) {
        return InvoiceStatus.fromString(statusStr, InvoiceStatus.CASH);
    }

    private Invoice createInvoiceEntity(InvoiceRequest req, User user, InvoiceStatus status) {
        Invoice invoice = new Invoice();
        invoice.setDate(req.getDate());
        invoice.setInvoiceNumber(generateOrValidateInvoiceNumber(req.getInvoiceNumber()));
        invoice.setUser(user);
        invoice.setStatus(status.getCode());
        invoice.setSupplyState(req.getSupplyState());
        invoice.setDescription(req.getDescription());

        // Set default values
        invoice.setTotalAmount(BigDecimal.ZERO);
        invoice.setTaxAmount(BigDecimal.ZERO);
        invoice.setGrandTotal(BigDecimal.ZERO);
        invoice.setPaidAmount(BigDecimal.ZERO);
        invoice.setRemainingAmount(BigDecimal.ZERO);

        return invoice;
    }

    private String generateOrValidateInvoiceNumber(String requestedNumber) {
        if (requestedNumber == null || requestedNumber.isBlank()) {
            return generateNextInvoiceNumber();
        }
        if (invoiceRepository.existsByInvoiceNumber(requestedNumber)) {
            log.warn("Invoice number {} already exists, generating new one", requestedNumber);
            return generateNextInvoiceNumber();
        }
        return requestedNumber;
    }

    /**
     * Process and links a Customer to given Invoice based on payment status.
     */
    private Customer handleCustomer(InvoiceRequest req, InvoiceStatus status, Invoice invoice) {
        String name = req.getCustomerName();
        String phone = req.getCustomerPhone();

        if (status == InvoiceStatus.CREDIT && (name == null || phone == null)) {
            throw new IllegalArgumentException("Customer name and phone are mandatory for CREDIT invoices");
        }

        if (status == InvoiceStatus.CASH && name == null) {
            name = "Cash Sale";
        }

        if (name != null) {
            Customer customer = customerSupplierService.findOrCreateCustomer(
                    req.getUserId(),
                    name,
                    phone,
                    req.getCustomerEmail()
            );

            invoice.setCustomer(customer);
            return customer;
        }

        return null;
    }

    private void processInvoiceItems(
            InvoiceRequest req,
            User user,
            Invoice saved,
            Set<String> zeroStockItems,
            Map<Long, Inventory> inventoryCache) {

        for (InvoiceItemRequest itemReq : req.getItems()) {
            if (itemReq.getItemName() == null) {
                throw new RuntimeException("Item name must be provided");
            }

            Item dbItem = findOrCreateItem(itemReq.getItemName(), user);
            InvoiceItem item = createInvoiceItem(saved, dbItem, itemReq);
            invoiceItemRepository.save(item);
            saved.getItems().add(item);

            decrementInventoryStock(user, dbItem, item.getQuantity(), zeroStockItems, inventoryCache);
        }
    }

    private Item findOrCreateItem(String itemName, User user) {
        List<Item> existingItems = itemRepository.findByNameAndUser(itemName, user);
        if (!existingItems.isEmpty()) {
            return existingItems.get(0);
        }

        Item newItem = new Item();
        newItem.setName(itemName);
        newItem.setUser(user);
        return itemRepository.save(newItem);
    }

    private InvoiceItem createInvoiceItem(Invoice invoice, Item item, InvoiceItemRequest itemReq) {
        InvoiceItem invoiceItem = new InvoiceItem();
        invoiceItem.setInvoice(invoice);
        invoiceItem.setItem(item);
        invoiceItem.setItemName(item.getName());

        BigDecimal qty = itemReq.getQuantity() != null ? itemReq.getQuantity() : BigDecimal.ZERO;
        BigDecimal price = itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : BigDecimal.ZERO;

        if (qty.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than 0 for item: " + item.getName());
        }
        if (price.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Rate must be greater than 0 for item: " + item.getName());
        }

        invoiceItem.setQuantity(qty);
        invoiceItem.setPrice(price);

        String hsnCode = item.getHsnSacCode();
        BigDecimal itemGstRate = item.getTaxRate();
//        if ((hsnCode != null && !hsnCode.isBlank()) && (itemGstRate == null || itemGstRate.compareTo(BigDecimal.ZERO) <= 0)) {
//            throw new IllegalArgumentException("GST rate is missing for HSN: " + hsnCode + " (item: " + item.getName() + ")");
//        }
        if ((itemGstRate == null || itemGstRate.compareTo(BigDecimal.ZERO) <= 0) && itemReq.getGstRate() != null) {
            itemGstRate = itemReq.getGstRate();
        }

        BigDecimal gstRate = itemGstRate != null ? itemGstRate : BigDecimal.ZERO;
        String taxType = itemReq.getTaxType() != null ? itemReq.getTaxType() : "TAX_EXCLUSIVE";

        invoiceItem.setHsnCode(hsnCode);
        invoiceItem.setGstRate(gstRate);
        invoiceItem.setTaxType(taxType);

        BigDecimal hundred = new BigDecimal("100");
        BigDecimal subtotal = price.multiply(qty);

        BigDecimal taxable;
        BigDecimal gstAmount;

        if ("WITHOUT_TAX".equalsIgnoreCase(taxType) || gstRate.compareTo(BigDecimal.ZERO) <= 0) {
            taxable = subtotal;
            gstAmount = BigDecimal.ZERO;
        } else if ("TAX_INCLUSIVE".equalsIgnoreCase(taxType)) {
            BigDecimal divisor = hundred.add(gstRate);
            if (divisor.compareTo(BigDecimal.ZERO) <= 0) {
                taxable = subtotal;
                gstAmount = BigDecimal.ZERO;
            } else {
                taxable = subtotal.multiply(hundred)
                        .divide(divisor, 2, RoundingMode.HALF_UP);
                gstAmount = subtotal.subtract(taxable);
            }
        } else {
            taxable = subtotal;
            gstAmount = taxable.multiply(gstRate)
                    .divide(hundred, 2, RoundingMode.HALF_UP);
        }

        BigDecimal halfGst = gstAmount.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);

        invoiceItem.setTaxableAmount(taxable.setScale(2, RoundingMode.HALF_UP));
        invoiceItem.setCgstAmount(halfGst);
        invoiceItem.setSgstAmount(halfGst);
        invoiceItem.setIgstAmount(BigDecimal.ZERO);
        invoiceItem.setTotalAmount(taxable.add(gstAmount).setScale(2, RoundingMode.HALF_UP));
        invoiceItem.setTax(gstAmount.setScale(2, RoundingMode.HALF_UP));

        itemReq.setHsnCode(hsnCode);
        itemReq.setGstRate(gstRate);
        itemReq.setTaxType(taxType);
        itemReq.setTaxableAmount(invoiceItem.getTaxableAmount());
        itemReq.setCgstAmount(invoiceItem.getCgstAmount());
        itemReq.setSgstAmount(invoiceItem.getSgstAmount());
        itemReq.setIgstAmount(invoiceItem.getIgstAmount());
        itemReq.setTotalAmount(invoiceItem.getTotalAmount());
        itemReq.setTaxAmount(invoiceItem.getTax());

        return invoiceItem;
    }

    private void calculateAndApplyTotals(InvoiceRequest req, Invoice saved, Customer customer) {
        BigDecimal totalTaxable = BigDecimal.ZERO;
        BigDecimal taxAmount = BigDecimal.ZERO;

        for (InvoiceItem item : saved.getItems()) {
            BigDecimal taxable = Optional.ofNullable(item.getTaxableAmount())
                    .orElseGet(() -> {
                        BigDecimal q = Optional.ofNullable(item.getQuantity()).orElse(BigDecimal.ZERO);
                        BigDecimal p = Optional.ofNullable(item.getPrice()).orElse(BigDecimal.ZERO);
                        return q.multiply(p);
                    });
            BigDecimal lineTax = Optional.ofNullable(item.getTax()).orElse(BigDecimal.ZERO);

            totalTaxable = totalTaxable.add(taxable);
            taxAmount = taxAmount.add(lineTax);
        }

        saved.setTotalAmount(totalTaxable);
        saved.setTaxAmount(taxAmount);

        BigDecimal commissionAmount = commissionService.calculateCommission(totalTaxable);
        if (commissionAmount.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal newTotalAmount = totalTaxable.subtract(commissionAmount);
            saved.setTotalAmount(newTotalAmount);
            saved.setGrandTotal(newTotalAmount.add(taxAmount));

            log.debug("Commission applied: Original={}, Commission={}, New Total={}, Grand Total={}",
                    totalTaxable, commissionAmount, newTotalAmount, saved.getGrandTotal());

            commissionService.recordCommissionHistory(
                    saved.getUser().getId(),
                    saved.getInvoiceNumber(),
                    totalTaxable,
                    false
            );
        } else {
            saved.setGrandTotal(totalTaxable.add(taxAmount));
        }
    }

    private void handlePaymentAmounts(Invoice saved, InvoiceRequest req, InvoiceStatus status) {
        if (status == InvoiceStatus.CASH) {
            saved.setPaidAmount(saved.getGrandTotal());
            saved.setRemainingAmount(BigDecimal.ZERO);
        } else if (status == InvoiceStatus.CREDIT) {
            BigDecimal paid = req.getPaidAmount() != null ? req.getPaidAmount() : BigDecimal.ZERO;
            saved.setPaidAmount(paid);
            BigDecimal remaining = saved.getGrandTotal().subtract(paid);
            saved.setRemainingAmount(remaining.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : remaining);
        }
    }

    private void updateCustomerBalance(Invoice saved) {
        if (saved.getCustomer() != null) {
            Customer customer = saved.getCustomer();
            BigDecimal current = Optional.ofNullable(customer.getBalance()).orElse(BigDecimal.ZERO);
            BigDecimal add = Optional.ofNullable(saved.getRemainingAmount()).orElse(BigDecimal.ZERO);
            customer.setBalance(current.add(add));
            customerRepository.save(customer);
            log.debug("Updated customer balance: Customer={}, New Balance={}",
                    customer.getId(), customer.getBalance());
        }
    }

    private void deductLoanFromWallet(Invoice saved, Long userId, Set<String> zeroStockItems) {
        if (saved.getGrandTotal() == null || saved.getGrandTotal().compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }

        BussinessWallet wallet = businessWalletService.getOrCreateBusinessWallet(userId);
        BigDecimal currentLoan = wallet.getCurrentBalance();

        BigDecimal commissionRate = commissionService.getCommissionRatePercent();
        BigDecimal rateDecimal = commissionRate.divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);
        BigDecimal deductionAmount = saved.getGrandTotal()
                .multiply(rateDecimal)
                .setScale(2, RoundingMode.HALF_UP);

        if (currentLoan.compareTo(BigDecimal.ZERO) <= 0) {
            log.debug("Loan balance is 0, skipping deduction for invoice: {}", saved.getInvoiceNumber());
            return;
        }

        if (currentLoan.compareTo(deductionAmount) < 0) {
            BigDecimal availableLoan = currentLoan;
            wallet.setCurrentBalance(BigDecimal.ZERO);
            wallet.setLoanPaidAmount(wallet.getLoanPaidAmount().add(availableLoan));

            businessWalletService.recordInvoiceDeductionHistory(
                    userId,
                    saved.getInvoiceNumber(),
                    availableLoan,
                    saved.getGrandTotal()
            );

            log.info("Partial loan deduction: Available={}, Deduction={}, New Balance=0",
                    availableLoan, deductionAmount);
        } else {
            BigDecimal newLoanBalance = currentLoan.subtract(deductionAmount);
            wallet.setCurrentBalance(newLoanBalance);
            wallet.setLoanPaidAmount(wallet.getLoanPaidAmount().add(deductionAmount));

            businessWalletService.recordInvoiceDeductionHistory(
                    userId,
                    saved.getInvoiceNumber(),
                    deductionAmount,
                    saved.getGrandTotal()
            );

            log.info("Loan deduction: Previous={}, Deduction={}, New Balance={}",
                    currentLoan, deductionAmount, newLoanBalance);
        }

        businessWalletService.saveWallet(wallet);
    }

    /**
     * Deduct 0.05% commission from user's personal wallet
     * MANDATORY - if this fails, entire invoice creation rolls back
     */
    private void deductCommissionFromPersonalWallet(Invoice invoice, Long userId) {
        if (invoice.getGrandTotal() == null || invoice.getGrandTotal().compareTo(BigDecimal.ZERO) <= 0) {
            log.debug("Invoice grand total is 0 or null, skipping personal wallet commission deduction");
            return;
        }

        try {
            log.info("Attempting to deduct personal wallet commission for invoice: {}, userId: {}, grandTotal: {}",
                    invoice.getInvoiceNumber(), userId, invoice.getGrandTotal());

            CommissionDeductionRequest deductionRequest = CommissionDeductionRequest.builder()
                    .userId(userId)
                    .invoiceId(invoice.getId())
                    .invoiceTotal(invoice.getGrandTotal())
                    .invoiceNumber(invoice.getInvoiceNumber())
                    .build();

            CommissionDeductionResponse deductionResponse =
                    walletDeductionClient.deductInvoiceCommission(deductionRequest);

            if (deductionResponse.isSuccess()) {
                log.info("Personal wallet commission deducted successfully: " +
                                "Invoice={}, Commission={}, PreviousBalance={}, NewBalance={}",
                        invoice.getInvoiceNumber(),
                        deductionResponse.getCommissionAmount(),
                        deductionResponse.getPreviousBalance(),
                        deductionResponse.getNewBalance());
            } else {
                log.error("Failed to deduct personal wallet commission: Invoice={}, Reason={}",
                        invoice.getInvoiceNumber(), deductionResponse.getMessage());

                throw new RuntimeException("Personal wallet commission deduction failed: " + deductionResponse.getMessage());
            }

        } catch (feign.FeignException e) {
            log.error("Error communicating with wallet service for commission deduction: Invoice={}, Error={}",
                    invoice.getInvoiceNumber(), e.getMessage(), e);

            throw new RuntimeException("Wallet service communication failed. Unable to deduct commission: " + e.getMessage(), e);

        } catch (Exception e) {
            log.error("Unexpected error during personal wallet commission deduction: Invoice={}, Error={}",
                    invoice.getInvoiceNumber(), e.getMessage(), e);

            throw new RuntimeException("Failed to process personal wallet commission: " + e.getMessage(), e);
        }
    }

    private String generateNextInvoiceNumber() {
        return invoiceRepository.findTopByOrderByIdDesc()
                .map(inv -> {
                    String last = inv.getInvoiceNumber();
                    try {
                        long n = Long.parseLong(last.replaceAll("[^0-9]", ""));
                        return String.valueOf(n + 1);
                    } catch (Exception e) {
                        return String.valueOf(inv.getId() + 1);
                    }
                })
                .orElse("1");
    }

    // ------------------ UPDATE INVOICE ------------------
    @Transactional
    public InvoiceResponse updateInvoice(Long id, InvoiceRequest req) {
        log.info("Updating invoice: ID={}, User={}", id, req.getUserId());

        Invoice existing = invoiceRepository.findByIdAndUser_Id(id, req.getUserId())
                .orElseThrow(() -> new com.example.gstapp.exception.ResourceNotFoundException("Invoice", id));

        existing.setInvoiceNumber(req.getInvoiceNumber());
        existing.setDate(req.getDate());
        if (req.getStatus() != null) {
            InvoiceStatus status = InvoiceStatus.fromString(req.getStatus(), InvoiceStatus.CASH);
            existing.setStatus(status.getCode());
        }
        existing.setSupplyState(req.getSupplyState());

        BigDecimal oldRemaining = Optional.ofNullable(existing.getRemainingAmount()).orElse(BigDecimal.ZERO);

        invoiceItemRepository.deleteAll(existing.getItems());
        existing.getItems().clear();

        for (InvoiceItemRequest itemReq : req.getItems()) {
            if (itemReq.getItemName() == null) {
                throw new RuntimeException("Item name must be provided");
            }

            List<Item> existingItems = itemRepository.findByNameAndUser(itemReq.getItemName(), existing.getUser());
            Item dbItem;

            if (!existingItems.isEmpty()) {
                dbItem = existingItems.get(0);
            } else {
                Item newItem = new Item();
                newItem.setName(itemReq.getItemName());
                newItem.setUser(existing.getUser());
                dbItem = itemRepository.save(newItem);
            }

            InvoiceItem item = createInvoiceItem(existing, dbItem, itemReq);
            invoiceItemRepository.save(item);
            existing.getItems().add(item);
        }

        var gstResponse = gstService.calculateGst(
                gstService.mapFromInvoiceRequest(req, existing.getCustomer())
        );
        existing.setTotalAmount(BigDecimal.valueOf(gstResponse.getTaxableValue()));
        existing.setTaxAmount(BigDecimal.valueOf(gstResponse.getTotalTax()));
        BigDecimal grandTotal = existing.getTotalAmount().add(existing.getTaxAmount());
        existing.setGrandTotal(grandTotal);

        InvoiceStatus status = InvoiceStatus.fromString(existing.getStatus(), InvoiceStatus.CASH);
        if (status == InvoiceStatus.CASH) {
            existing.setPaidAmount(grandTotal);
            existing.setRemainingAmount(BigDecimal.ZERO);
        } else if (status == InvoiceStatus.CREDIT) {
            BigDecimal paid = req.getPaidAmount() != null ? req.getPaidAmount() : BigDecimal.ZERO;
            existing.setPaidAmount(paid);
            BigDecimal remaining = grandTotal.subtract(paid);
            existing.setRemainingAmount(remaining.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : remaining);
        }

        Invoice updated = invoiceRepository.save(existing);

        if (existing.getCustomer() != null) {
            Customer c = existing.getCustomer();
            BigDecimal newRemaining = Optional.ofNullable(updated.getRemainingAmount()).orElse(BigDecimal.ZERO);
            BigDecimal delta = newRemaining.subtract(oldRemaining);
            BigDecimal current = Optional.ofNullable(c.getBalance()).orElse(BigDecimal.ZERO);
            c.setBalance(current.add(delta));
            customerRepository.save(c);
        }

        log.info("Invoice updated successfully: ID={}", updated.getId());
        return InvoiceMapper.toResponse(updated);
    }

    public InvoiceResponse getInvoiceById(Long id, Long userId) {
        return invoiceRepository.findByIdAndUser_Id(id, userId)
                .map(InvoiceMapper::toResponse)
                .orElseThrow(() -> new com.example.gstapp.exception.ResourceNotFoundException("Invoice", id));
    }

    public Page<InvoiceResponse> listInvoices(Long userId, Pageable p, Long customerId) {
        Page<Invoice> page = (customerId != null)
                ? invoiceRepository.findByUserIdAndCustomer_Id(userId, customerId, p)
                : invoiceRepository.findByUser_Id(userId, p);
        return page.map(InvoiceMapper::toResponse);
    }

    public void deleteInvoice(Long id, Long userId) {
        Invoice invoice = invoiceRepository.findByIdAndUser_Id(id, userId)
                .orElseThrow(() -> new com.example.gstapp.exception.ResourceNotFoundException("Invoice", id));
        invoiceRepository.delete(invoice);
        log.info("Invoice deleted: ID={}", id);
    }

    public void sendInvoice(Long id, Long userId, String channel) {
        Invoice invoice = invoiceRepository.findByIdAndUser_Id(id, userId)
                .orElseThrow(() -> new RuntimeException("Invoice not found"));

        if ("EMAIL".equalsIgnoreCase(channel)) {
            log.info("Sending invoice via Email: Invoice={}", invoice.getInvoiceNumber());
        } else if ("WHATSAPP".equalsIgnoreCase(channel)) {
            log.info("Sending invoice via WhatsApp: Invoice={}", invoice.getInvoiceNumber());
        }
    }

    public InvoiceResponse calculateTotals(InvoiceRequest req) {
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal tax = BigDecimal.ZERO;

        for (InvoiceItemRequest item : req.getItems()) {
            BigDecimal itemTotal = item.getUnitPrice().multiply(item.getQuantity());
            BigDecimal itemTax = itemTotal.multiply(item.getTaxRate().divide(BigDecimal.valueOf(100)));
            total = total.add(itemTotal);
            tax = tax.add(itemTax);
        }

        return new InvoiceResponse(total, tax, total.add(tax));
    }

    private InvoiceResponse buildInvoiceResponse(Invoice invoice, Set<String> zeroStockItems) {
        InvoiceResponse response = InvoiceMapper.toResponse(invoice);
        response.setZeroStockItems(new ArrayList<>(zeroStockItems));
        return response;
    }

    private void decrementInventoryStock(
            User user,
            Item item,
            BigDecimal quantity,
            Set<String> zeroStockItems,
            Map<Long, Inventory> inventoryCache) {
        if (quantity == null || quantity.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }

        Inventory inventory = inventoryCache.computeIfAbsent(
                item.getId(),
                id -> findInventoryOrThrow(user, item)
        );

        int quantityToDeduct = requireSaleUnits(quantity, item.getName());

        int currentStock = Optional.ofNullable(inventory.getCurrentStock()).orElse(0);
        if (currentStock <= 0) {
            throw new IllegalArgumentException("Stock is 0 for item: " + item.getName());
        }
        if (currentStock < quantityToDeduct) {
            throw new IllegalArgumentException("Only " + currentStock + " units of " + item.getName()
                    + " are available in inventory");
        }

        int updatedStock = currentStock - quantityToDeduct;
        inventory.setCurrentStock(updatedStock);
        inventory.setLastUpdated(new Date());
        inventoryRepository.save(inventory);

        if (updatedStock == 0) {
            zeroStockItems.add(item.getName());
        }
    }

    private Inventory findInventoryOrThrow(User user, Item item) {
        return inventoryRepository.findByItemIdAndUser(item.getId(), user)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Item '" + item.getName() + "' is not in your inventory. Please add it before creating an invoice."
                ));
    }

    private int requireSaleUnits(BigDecimal quantity, String itemName) {
        if (quantity == null) {
            throw new IllegalArgumentException("Quantity is required for item: " + itemName);
        }
        if (quantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than 0 for item: " + itemName);
        }
        try {
            return quantity.setScale(0, RoundingMode.UNNECESSARY).intValueExact();
        } catch (ArithmeticException ex) {
            throw new IllegalArgumentException("Quantity for item " + itemName + " must be a whole number");
        }
    }
}


//package com.example.gstapp.service.invoice;
//
//import java.math.BigDecimal;
//import java.math.RoundingMode;
//import java.util.ArrayList;
//import java.util.List;
//import java.util.Date;
//import java.util.LinkedHashSet;
//import java.util.Map;
//import java.util.Optional;
//import java.util.Set;
//import java.util.concurrent.ConcurrentHashMap;
//
//import org.springframework.data.domain.Page;
//import org.springframework.data.domain.Pageable;
//import org.springframework.stereotype.Service;
//import org.springframework.transaction.annotation.Transactional;
//
//import com.example.gstapp.dto.invoice.InvoiceItemRequest;
//import com.example.gstapp.dto.invoice.InvoiceRequest;
//import com.example.gstapp.dto.invoice.InvoiceResponse;
//import com.example.gstapp.mapper.InvoiceMapper;
//import com.example.gstapp.model.wallet.BussinessWallet;
//import com.example.gstapp.model.customer.Customer;
//import com.example.gstapp.model.invoice.Invoice;
//import com.example.gstapp.model.invoice.InvoiceItem;
//import com.example.gstapp.model.inventory.Inventory;
//import com.example.gstapp.model.inventory.Item;
//import com.example.gstapp.model.authentication.User;
//import com.example.gstapp.model.enums.InvoiceStatus;
//import com.example.gstapp.repository.customer.CustomerRepository;
//import com.example.gstapp.repository.inventory.InventoryRepository;
//import com.example.gstapp.repository.invoice.InvoiceItemRepository;
//import com.example.gstapp.repository.invoice.InvoiceRepository;
//import com.example.gstapp.repository.inventory.ItemRepository;
//import com.example.gstapp.repository.authentication.UserRepository;
//import com.example.gstapp.service.accounting.GstService;
//import com.example.gstapp.service.customer.CustomerSupplierService;
//import com.example.gstapp.service.wallet.BusinessWalletService;
//import com.example.gstapp.service.wallet.CommissionService;
//
//import lombok.RequiredArgsConstructor;
//import lombok.extern.slf4j.Slf4j;
//
//@Slf4j
//@Service
//@RequiredArgsConstructor
//public class InvoiceService {
//
//    private final InvoiceRepository invoiceRepository;
//    private final InvoiceItemRepository invoiceItemRepository;
//    private final UserRepository userRepository;
//    private final ItemRepository itemRepository;
//    private final InventoryRepository inventoryRepository;
//    private final GstService gstService;
//    private final CustomerSupplierService customerSupplierService;
//    private final CustomerRepository customerRepository;
//    private final BusinessWalletService businessWalletService;
//    private final CommissionService commissionService;
//
//    @Transactional
//    public InvoiceResponse createInvoice(InvoiceRequest req) {
//        log.info("Creating invoice for user: {}", req.getUserId());
//
//        // 1️⃣ Fetch User
//        User user = fetchUser(req.getUserId());
//
//        // 2️⃣ Determine invoice status
//        InvoiceStatus status = determineInvoiceStatus(req.getStatus());
//
//        // 3️⃣ Create and save invoice entity
//        Invoice invoice = createInvoiceEntity(req, user, status);
//        Invoice saved = invoiceRepository.save(invoice);
//        log.debug("Invoice created with ID: {} and number: {}", saved.getId(), saved.getInvoiceNumber());
//
//        // 4️⃣ Handle customer
//        Customer customer = handleCustomer(req, status, saved);
//
//        // 5️⃣ Process invoice items
//        Set<String> zeroStockItems = new LinkedHashSet<>();
//        Map<Long, Inventory> inventoryCache = new ConcurrentHashMap<>();
//        processInvoiceItems(req, user, saved, zeroStockItems, inventoryCache);
//
//        // 6️⃣ Calculate totals and apply commission
//        calculateAndApplyTotals(req, saved, customer);
//
//        // 7️⃣ Handle payment amounts
//        handlePaymentAmounts(saved, req, status);
//
//        // 8️⃣ Save final invoice
//        saved = invoiceRepository.save(saved);
//
//        // 9️⃣ Update customer balance
//        updateCustomerBalance(saved);
//
//        // 🔟 Deduct loan from business wallet
//        deductLoanFromWallet(saved, req.getUserId(), zeroStockItems);
//
//        log.info("Invoice created successfully: ID={}, Number={}, Total={}",
//                saved.getId(), saved.getInvoiceNumber(), saved.getGrandTotal());
//        return buildInvoiceResponse(saved, zeroStockItems);
//    }
//
//    // ==================== Helper Methods ====================
//
//    private User fetchUser(Long userId) {
//        return userRepository.findById(userId)
//                .orElseThrow(() -> new RuntimeException("User not found"));
//    }
//
//    private InvoiceStatus determineInvoiceStatus(String statusStr) {
//        return InvoiceStatus.fromString(statusStr, InvoiceStatus.CASH);
//    }
//
//    private Invoice createInvoiceEntity(InvoiceRequest req, User user, InvoiceStatus status) {
//        Invoice invoice = new Invoice();
//        invoice.setDate(req.getDate());
//        invoice.setInvoiceNumber(generateOrValidateInvoiceNumber(req.getInvoiceNumber()));
//        invoice.setUser(user);
//        invoice.setStatus(status.getCode());
//        invoice.setSupplyState(req.getSupplyState());
//        invoice.setDescription(req.getDescription());
//
//        // Set default values
//        invoice.setTotalAmount(BigDecimal.ZERO);
//        invoice.setTaxAmount(BigDecimal.ZERO);
//        invoice.setGrandTotal(BigDecimal.ZERO);
//        invoice.setPaidAmount(BigDecimal.ZERO);
//        invoice.setRemainingAmount(BigDecimal.ZERO);
//
//        return invoice;
//    }
//
//    private String generateOrValidateInvoiceNumber(String requestedNumber) {
//        if (requestedNumber == null || requestedNumber.isBlank()) {
//            return generateNextInvoiceNumber();
//        }
//        if (invoiceRepository.existsByInvoiceNumber(requestedNumber)) {
//            log.warn("Invoice number {} already exists, generating new one", requestedNumber);
//            return generateNextInvoiceNumber();
//        }
//        return requestedNumber;
//    }
//
//	/**
//	* Process and links a Customer to given Invoice based on payment status.
//	* <p>
//	* This method performs the following operations:
//	* <ol>
//	* <li> Validates that Customer Name and phone number present for {@code CREDIT} invoices. </li>
//	* <li> Defafults the Customer Name to "Cash Sale" for {@code CASH} invoices where no name is present. </li>
//	* <li> Finds or create Customer Entity using the {@code customerSupplierService}. </li>
//	* <li> Associates the resolved customer with provided {@code invoice} entity </li>
//	* </ol>
//	*
//	* @param req     The request object containing customer details (name, phone, email, userId).
// 	* @param status  The current status of the invoice (e.g., CASH, CREDIT).
// 	* @param invoice The target Invoice entity to be updated with the customer association.
// 	* @return The resolved {@link Customer} entity, or {@code null} if no customer name was provided
// 	* and the status did not trigger a default "Cash Sale".
// 	* @throws IllegalArgumentException if the status is {@code CREDIT} but the customer name or phone is missing.
//	*/
//    private Customer handleCustomer(InvoiceRequest req, InvoiceStatus status, Invoice invoice) {
//		// Map data to local variables for easy handling
//        String name = req.getCustomerName();
//        String phone = req.getCustomerPhone();
//
//        // Validate CREDIT requirements
//        if (status == InvoiceStatus.CREDIT && (name == null || phone == null)) {
//            throw new IllegalArgumentException("Customer name and phone are mandatory for CREDIT invoices");
//        }
//
//        // Handle default "Cash Sale" logic
//        // If it is CASH and no name is provided, default to "Cash Sale"
//        if (status == InvoiceStatus.CASH && name == null) {
//            name = "Cash Sale";
//        }
//
//        // Create and Link Customer
//        // We only proceed if we have a valid name (either from input or the "Cash Sale" default)
//        if (name != null) {
//            Customer customer = customerSupplierService.findOrCreateCustomer(
//                    req.getUserId(),
//                    name,
//                    phone,
//                    req.getCustomerEmail()
//            );
//
//            invoice.setCustomer(customer);
//            return customer;
//        }
//
//        return null;
//    }
//
//    private void processInvoiceItems(
//            InvoiceRequest req,
//            User user,
//            Invoice saved,
//            Set<String> zeroStockItems,
//            Map<Long, Inventory> inventoryCache) {
//
//        for (InvoiceItemRequest itemReq : req.getItems()) {
//            if (itemReq.getItemName() == null) {
//                throw new RuntimeException("Item name must be provided");
//            }
//
//            Item dbItem = findOrCreateItem(itemReq.getItemName(), user);
//            InvoiceItem item = createInvoiceItem(saved, dbItem, itemReq);
//            invoiceItemRepository.save(item);
//            saved.getItems().add(item);
//
//            decrementInventoryStock(user, dbItem, item.getQuantity(), zeroStockItems, inventoryCache);
//        }
//    }
//
//    private Item findOrCreateItem(String itemName, User user) {
//        List<Item> existingItems = itemRepository.findByNameAndUser(itemName, user);
//        if (!existingItems.isEmpty()) {
//            return existingItems.get(0);
//        }
//
//        Item newItem = new Item();
//        newItem.setName(itemName);
//        newItem.setUser(user);
//        return itemRepository.save(newItem);
//    }
//
//    /**
//     * Build an InvoiceItem with GST/HSN snapshot and per-line tax calculation.
//     * Follows Vyapar-style logic using taxType and gstRate.
//     */
//    private InvoiceItem createInvoiceItem(Invoice invoice, Item item, InvoiceItemRequest itemReq) {
//        InvoiceItem invoiceItem = new InvoiceItem();
//        invoiceItem.setInvoice(invoice);
//        invoiceItem.setItem(item);
//        invoiceItem.setItemName(item.getName());
//
//        BigDecimal qty = itemReq.getQuantity() != null ? itemReq.getQuantity() : BigDecimal.ZERO;
//        BigDecimal price = itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : BigDecimal.ZERO;
//
//        if (qty.compareTo(BigDecimal.ZERO) <= 0) {
//            throw new IllegalArgumentException("Quantity must be greater than 0 for item: " + item.getName());
//        }
//        if (price.compareTo(BigDecimal.ZERO) <= 0) {
//            throw new IllegalArgumentException("Rate must be greater than 0 for item: " + item.getName());
//        }
//
//        invoiceItem.setQuantity(qty);
//        invoiceItem.setPrice(price);
//
//        // Snapshot HSN and GST from Item / request (for audit safety)
//        String hsnCode = item.getHsnSacCode();
//        BigDecimal itemGstRate = item.getTaxRate();
//        if ((hsnCode != null && !hsnCode.isBlank()) && (itemGstRate == null || itemGstRate.compareTo(BigDecimal.ZERO) <= 0)) {
//            throw new IllegalArgumentException("GST rate is missing for HSN: " + hsnCode + " (item: " + item.getName() + ")");
//        }
//        // Allow explicit override only if itemGstRate is null
//        if ((itemGstRate == null || itemGstRate.compareTo(BigDecimal.ZERO) <= 0) && itemReq.getGstRate() != null) {
//            itemGstRate = itemReq.getGstRate();
//        }
//
//        BigDecimal gstRate = itemGstRate != null ? itemGstRate : BigDecimal.ZERO;
//
//        String taxType = itemReq.getTaxType() != null ? itemReq.getTaxType() : "TAX_EXCLUSIVE";
//
//        invoiceItem.setHsnCode(hsnCode);
//        invoiceItem.setGstRate(gstRate);
//        invoiceItem.setTaxType(taxType);
//
//        // --- GST calculation per requirement ---
//        BigDecimal hundred = new BigDecimal("100");
//        BigDecimal subtotal = price.multiply(qty); // before any invoice-level discount
//
//        BigDecimal taxable;
//        BigDecimal gstAmount;
//
//        if ("WITHOUT_TAX".equalsIgnoreCase(taxType) || gstRate.compareTo(BigDecimal.ZERO) <= 0) {
//            taxable = subtotal;
//            gstAmount = BigDecimal.ZERO;
//        } else if ("TAX_INCLUSIVE".equalsIgnoreCase(taxType)) {
//            // totalAmount = rate × qty (already includes GST)
//            BigDecimal divisor = hundred.add(gstRate);
//            if (divisor.compareTo(BigDecimal.ZERO) <= 0) {
//                taxable = subtotal;
//                gstAmount = BigDecimal.ZERO;
//            } else {
//                taxable = subtotal.multiply(hundred)
//                        .divide(divisor, 2, RoundingMode.HALF_UP);
//                gstAmount = subtotal.subtract(taxable);
//            }
//        } else { // TAX_EXCLUSIVE (default)
//            taxable = subtotal;
//            gstAmount = taxable.multiply(gstRate)
//                    .divide(hundred, 2, RoundingMode.HALF_UP);
//        }
//
//        BigDecimal halfGst = gstAmount.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
//
//        invoiceItem.setTaxableAmount(taxable.setScale(2, RoundingMode.HALF_UP));
//        invoiceItem.setCgstAmount(halfGst);
//        invoiceItem.setSgstAmount(halfGst);
//        invoiceItem.setIgstAmount(BigDecimal.ZERO); // IGST handling can be added later based on state of supply
//        invoiceItem.setTotalAmount(taxable.add(gstAmount).setScale(2, RoundingMode.HALF_UP));
//
//        // Legacy total tax field (for older consumers)
//        invoiceItem.setTax(gstAmount.setScale(2, RoundingMode.HALF_UP));
//
//        // Also populate legacy DTO fields for compatibility, if caller reads back
//        itemReq.setHsnCode(hsnCode);
//        itemReq.setGstRate(gstRate);
//        itemReq.setTaxType(taxType);
//        itemReq.setTaxableAmount(invoiceItem.getTaxableAmount());
//        itemReq.setCgstAmount(invoiceItem.getCgstAmount());
//        itemReq.setSgstAmount(invoiceItem.getSgstAmount());
//        itemReq.setIgstAmount(invoiceItem.getIgstAmount());
//        itemReq.setTotalAmount(invoiceItem.getTotalAmount());
//        itemReq.setTaxAmount(invoiceItem.getTax());
//
//        return invoiceItem;
//    }
//
//    private void calculateAndApplyTotals(InvoiceRequest req, Invoice saved, Customer customer) {
//        // Calculate totals from invoice items snapshot
//        BigDecimal totalTaxable = BigDecimal.ZERO;
//        BigDecimal taxAmount = BigDecimal.ZERO;
//
//        for (InvoiceItem item : saved.getItems()) {
//            BigDecimal taxable = Optional.ofNullable(item.getTaxableAmount())
//                    .orElseGet(() -> {
//                        BigDecimal q = Optional.ofNullable(item.getQuantity()).orElse(BigDecimal.ZERO);
//                        BigDecimal p = Optional.ofNullable(item.getPrice()).orElse(BigDecimal.ZERO);
//                        return q.multiply(p);
//                    });
//            BigDecimal lineTax = Optional.ofNullable(item.getTax()).orElse(BigDecimal.ZERO);
//
//            totalTaxable = totalTaxable.add(taxable);
//            taxAmount = taxAmount.add(lineTax);
//        }
//
//        saved.setTotalAmount(totalTaxable);
//        saved.setTaxAmount(taxAmount);
//
//        // Apply commission using CommissionService (based on taxable value)
//        BigDecimal commissionAmount = commissionService.calculateCommission(totalTaxable);
//        if (commissionAmount.compareTo(BigDecimal.ZERO) > 0) {
//            BigDecimal newTotalAmount = totalTaxable.subtract(commissionAmount);
//            saved.setTotalAmount(newTotalAmount);
//            saved.setGrandTotal(newTotalAmount.add(taxAmount));
//
//            log.debug("Commission applied: Original={}, Commission={}, New Total={}, Grand Total={}",
//                    totalTaxable, commissionAmount, newTotalAmount, saved.getGrandTotal());
//
//            // Record commission history
//            commissionService.recordCommissionHistory(
//                    saved.getUser().getId(),
//                    saved.getInvoiceNumber(),
//                    totalTaxable,
//                    false
//            );
//        } else {
//            saved.setGrandTotal(totalTaxable.add(taxAmount));
//        }
//    }
//
//    private void handlePaymentAmounts(Invoice saved, InvoiceRequest req, InvoiceStatus status) {
//        if (status == InvoiceStatus.CASH) {
//            saved.setPaidAmount(saved.getGrandTotal());
//            saved.setRemainingAmount(BigDecimal.ZERO);
//        } else if (status == InvoiceStatus.CREDIT) {
//            BigDecimal paid = req.getPaidAmount() != null ? req.getPaidAmount() : BigDecimal.ZERO;
//            saved.setPaidAmount(paid);
//            BigDecimal remaining = saved.getGrandTotal().subtract(paid);
//            saved.setRemainingAmount(remaining.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : remaining);
//        }
//    }
//
//    private void updateCustomerBalance(Invoice saved) {
//        if (saved.getCustomer() != null) {
//            Customer customer = saved.getCustomer();
//            BigDecimal current = Optional.ofNullable(customer.getBalance()).orElse(BigDecimal.ZERO);
//            BigDecimal add = Optional.ofNullable(saved.getRemainingAmount()).orElse(BigDecimal.ZERO);
//            customer.setBalance(current.add(add));
//            customerRepository.save(customer);
//            log.debug("Updated customer balance: Customer={}, New Balance={}",
//                    customer.getId(), customer.getBalance());
//        }
//    }
//
//    private void deductLoanFromWallet(Invoice saved, Long userId, Set<String> zeroStockItems) {
//        if (saved.getGrandTotal() == null || saved.getGrandTotal().compareTo(BigDecimal.ZERO) <= 0) {
//            return;
//        }
//
//        BussinessWallet wallet = businessWalletService.getOrCreateBusinessWallet(userId);
//        BigDecimal currentLoan = wallet.getCurrentBalance();
//
//        // Calculate deduction amount using commission rate from CommissionService
//        BigDecimal commissionRate = commissionService.getCommissionRatePercent();
//        BigDecimal rateDecimal = commissionRate.divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);
//        BigDecimal deductionAmount = saved.getGrandTotal()
//                .multiply(rateDecimal)
//                .setScale(2, RoundingMode.HALF_UP);
//
//        if (currentLoan.compareTo(BigDecimal.ZERO) <= 0) {
//            log.debug("Loan balance is 0, skipping deduction for invoice: {}", saved.getInvoiceNumber());
//            return;
//        }
//
//        if (currentLoan.compareTo(deductionAmount) < 0) {
//            // Partial deduction
//            BigDecimal availableLoan = currentLoan;
//            wallet.setCurrentBalance(BigDecimal.ZERO);
//            wallet.setLoanPaidAmount(wallet.getLoanPaidAmount().add(availableLoan));
//
//            businessWalletService.recordInvoiceDeductionHistory(
//                    userId,
//                    saved.getInvoiceNumber(),
//                    availableLoan,
//                    saved.getGrandTotal()
//            );
//
//            log.info("Partial loan deduction: Available={}, Deduction={}, New Balance=0",
//                    availableLoan, deductionAmount);
//        } else {
//            // Full deduction
//            BigDecimal newLoanBalance = currentLoan.subtract(deductionAmount);
//            wallet.setCurrentBalance(newLoanBalance);
//            wallet.setLoanPaidAmount(wallet.getLoanPaidAmount().add(deductionAmount));
//
//            businessWalletService.recordInvoiceDeductionHistory(
//                    userId,
//                    saved.getInvoiceNumber(),
//                    deductionAmount,
//                    saved.getGrandTotal()
//            );
//
//            log.info("Loan deduction: Previous={}, Deduction={}, New Balance={}",
//                    currentLoan, deductionAmount, newLoanBalance);
//        }
//
//        businessWalletService.saveWallet(wallet);
//    }
//
//    private String generateNextInvoiceNumber() {
//        return invoiceRepository.findTopByOrderByIdDesc()
//                .map(inv -> {
//                    String last = inv.getInvoiceNumber();
//                    try {
//                        long n = Long.parseLong(last.replaceAll("[^0-9]", ""));
//                        return String.valueOf(n + 1);
//                    } catch (Exception e) {
//                        return String.valueOf(inv.getId() + 1);
//                    }
//                })
//                .orElse("1");
//    }
//
//    // ------------------ UPDATE INVOICE ------------------
//    @Transactional
//    public InvoiceResponse updateInvoice(Long id, InvoiceRequest req) {
//        log.info("Updating invoice: ID={}, User={}", id, req.getUserId());
//
//        Invoice existing = invoiceRepository.findByIdAndUser_Id(id, req.getUserId())
//                .orElseThrow(() -> new com.example.gstapp.exception.ResourceNotFoundException("Invoice", id));
//
//        // Update basic info
//        existing.setInvoiceNumber(req.getInvoiceNumber());
//        existing.setDate(req.getDate());
//        if (req.getStatus() != null) {
//            InvoiceStatus status = InvoiceStatus.fromString(req.getStatus(), InvoiceStatus.CASH);
//            existing.setStatus(status.getCode());
//        }
//        existing.setSupplyState(req.getSupplyState());
//
//        // Capture old remaining for balance delta
//        BigDecimal oldRemaining = Optional.ofNullable(existing.getRemainingAmount()).orElse(BigDecimal.ZERO);
//
//        // Clear and rebuild items
//        invoiceItemRepository.deleteAll(existing.getItems());
//        existing.getItems().clear();
//
//        for (InvoiceItemRequest itemReq : req.getItems()) {
//            if (itemReq.getItemName() == null) {
//                throw new RuntimeException("Item name must be provided");
//            }
//
//            List<Item> existingItems = itemRepository.findByNameAndUser(itemReq.getItemName(), existing.getUser());
//            Item dbItem;
//
//            if (!existingItems.isEmpty()) {
//                dbItem = existingItems.get(0);
//            } else {
//                Item newItem = new Item();
//                newItem.setName(itemReq.getItemName());
//                newItem.setUser(existing.getUser());
//                dbItem = itemRepository.save(newItem);
//            }
//
//            InvoiceItem item = createInvoiceItem(existing, dbItem, itemReq);
//            invoiceItemRepository.save(item);
//            existing.getItems().add(item);
//        }
//
//        // Recalculate totals
//        var gstResponse = gstService.calculateGst(
//                gstService.mapFromInvoiceRequest(req, existing.getCustomer())
//        );
//        existing.setTotalAmount(BigDecimal.valueOf(gstResponse.getTaxableValue()));
//        existing.setTaxAmount(BigDecimal.valueOf(gstResponse.getTotalTax()));
//        BigDecimal grandTotal = existing.getTotalAmount().add(existing.getTaxAmount());
//        existing.setGrandTotal(grandTotal);
//
//        // Payment logic
//        InvoiceStatus status = InvoiceStatus.fromString(existing.getStatus(), InvoiceStatus.CASH);
//        if (status == InvoiceStatus.CASH) {
//            existing.setPaidAmount(grandTotal);
//            existing.setRemainingAmount(BigDecimal.ZERO);
//        } else if (status == InvoiceStatus.CREDIT) {
//            BigDecimal paid = req.getPaidAmount() != null ? req.getPaidAmount() : BigDecimal.ZERO;
//            existing.setPaidAmount(paid);
//            BigDecimal remaining = grandTotal.subtract(paid);
//            existing.setRemainingAmount(remaining.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : remaining);
//        }
//
//        // Persist invoice
//        Invoice updated = invoiceRepository.save(existing);
//
//        // Adjust customer balance by delta
//        if (existing.getCustomer() != null) {
//            Customer c = existing.getCustomer();
//            BigDecimal newRemaining = Optional.ofNullable(updated.getRemainingAmount()).orElse(BigDecimal.ZERO);
//            BigDecimal delta = newRemaining.subtract(oldRemaining);
//            BigDecimal current = Optional.ofNullable(c.getBalance()).orElse(BigDecimal.ZERO);
//            c.setBalance(current.add(delta));
//            customerRepository.save(c);
//        }
//
//        log.info("Invoice updated successfully: ID={}", updated.getId());
//        return InvoiceMapper.toResponse(updated);
//    }
//
//    public InvoiceResponse getInvoiceById(Long id, Long userId) {
//        return invoiceRepository.findByIdAndUser_Id(id, userId)
//                .map(InvoiceMapper::toResponse)
//                .orElseThrow(() -> new com.example.gstapp.exception.ResourceNotFoundException("Invoice", id));
//    }
//
//    public Page<InvoiceResponse> listInvoices(Long userId, Pageable p, Long customerId) {
//        Page<Invoice> page = (customerId != null)
//                ? invoiceRepository.findByUserIdAndCustomer_Id(userId, customerId, p)
//                : invoiceRepository.findByUser_Id(userId, p);
//        return page.map(InvoiceMapper::toResponse);
//    }
//
//    public void deleteInvoice(Long id, Long userId) {
//        Invoice invoice = invoiceRepository.findByIdAndUser_Id(id, userId)
//                .orElseThrow(() -> new com.example.gstapp.exception.ResourceNotFoundException("Invoice", id));
//        invoiceRepository.delete(invoice);
//        log.info("Invoice deleted: ID={}", id);
//    }
//
//    public void sendInvoice(Long id, Long userId, String channel) {
//        Invoice invoice = invoiceRepository.findByIdAndUser_Id(id, userId)
//                .orElseThrow(() -> new RuntimeException("Invoice not found"));
//
//        if ("EMAIL".equalsIgnoreCase(channel)) {
//            log.info("Sending invoice via Email: Invoice={}", invoice.getInvoiceNumber());
//        } else if ("WHATSAPP".equalsIgnoreCase(channel)) {
//            log.info("Sending invoice via WhatsApp: Invoice={}", invoice.getInvoiceNumber());
//        }
//    }
//
//    public InvoiceResponse calculateTotals(InvoiceRequest req) {
//        BigDecimal total = BigDecimal.ZERO;
//        BigDecimal tax = BigDecimal.ZERO;
//
//        for (InvoiceItemRequest item : req.getItems()) {
//            BigDecimal itemTotal = item.getUnitPrice().multiply(item.getQuantity());
//            BigDecimal itemTax = itemTotal.multiply(item.getTaxRate().divide(BigDecimal.valueOf(100)));
//            total = total.add(itemTotal);
//            tax = tax.add(itemTax);
//        }
//
//        return new InvoiceResponse(total, tax, total.add(tax));
//    }
//
//    private InvoiceResponse buildInvoiceResponse(Invoice invoice, Set<String> zeroStockItems) {
//        InvoiceResponse response = InvoiceMapper.toResponse(invoice);
//        response.setZeroStockItems(new ArrayList<>(zeroStockItems));
//        return response;
//    }
//
//    private void decrementInventoryStock(
//            User user,
//            Item item,
//            BigDecimal quantity,
//            Set<String> zeroStockItems,
//            Map<Long, Inventory> inventoryCache) {
//        if (quantity == null || quantity.compareTo(BigDecimal.ZERO) <= 0) {
//            return;
//        }
//
//        Inventory inventory = inventoryCache.computeIfAbsent(
//                item.getId(),
//                id -> findInventoryOrThrow(user, item)
//        );
//
//        int quantityToDeduct = requireSaleUnits(quantity, item.getName());
//
//        int currentStock = Optional.ofNullable(inventory.getCurrentStock()).orElse(0);
//        if (currentStock <= 0) {
//            throw new IllegalArgumentException("Stock is 0 for item: " + item.getName());
//        }
//        if (currentStock < quantityToDeduct) {
//            throw new IllegalArgumentException("Only " + currentStock + " units of " + item.getName()
//                    + " are available in inventory");
//        }
//
//        int updatedStock = currentStock - quantityToDeduct;
//        inventory.setCurrentStock(updatedStock);
//        inventory.setLastUpdated(new Date());
//        inventoryRepository.save(inventory);
//
//        if (updatedStock == 0) {
//            zeroStockItems.add(item.getName());
//        }
//    }
//
//    private Inventory findInventoryOrThrow(User user, Item item) {
//        return inventoryRepository.findByItemIdAndUser(item.getId(), user)
//                .orElseThrow(() -> new IllegalArgumentException(
//                        "Item '" + item.getName() + "' is not in your inventory. Please add it before creating an invoice."
//                ));
//    }
//
//    private int requireSaleUnits(BigDecimal quantity, String itemName) {
//        if (quantity == null) {
//            throw new IllegalArgumentException("Quantity is required for item: " + itemName);
//        }
//        if (quantity.compareTo(BigDecimal.ZERO) <= 0) {
//            throw new IllegalArgumentException("Quantity must be greater than 0 for item: " + itemName);
//        }
//        try {
//            return quantity.setScale(0, RoundingMode.UNNECESSARY).intValueExact();
//        } catch (ArithmeticException ex) {
//            throw new IllegalArgumentException("Quantity for item " + itemName + " must be a whole number");
//        }
//    }
//}
