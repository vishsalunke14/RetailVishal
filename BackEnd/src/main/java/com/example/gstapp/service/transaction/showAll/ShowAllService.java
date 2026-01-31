package com.example.gstapp.service.transaction.showAll;

import com.example.gstapp.dto.transaction.PaymentDTO;
import com.example.gstapp.dto.transaction.showAll.AllTransactionsDto;
import com.example.gstapp.dto.transaction.showAll.AllTransactionsListDto;
import com.example.gstapp.dto.transaction.showAll.DayBookDto;
import com.example.gstapp.dto.transaction.showAll.DayBookItemsDto;

import com.example.gstapp.model.expense.Expense;
import com.example.gstapp.model.invoice.Invoice;
import com.example.gstapp.model.purchase.Purchase;
import com.example.gstapp.model.transaction.DeliveryChallan;
import com.example.gstapp.model.transaction.PaymentIn;
import com.example.gstapp.model.transaction.PaymentOut;
import com.example.gstapp.model.transaction.SaleReturn;

import com.example.gstapp.repository.expense.ExpenseRepository;
import com.example.gstapp.repository.invoice.InvoiceRepository;
import com.example.gstapp.repository.transaction.*;

import com.example.gstapp.service.authentication.SecurityService;
import com.example.gstapp.service.report.ReportQueryService;
import com.example.gstapp.service.transaction.PaymentService;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;

/**
 * Service class responsible for aggregating transaction data for reporting and display purposes.
 * <p>
 * This service handles:
 * <ul>
 * <li>Generating the "Day Book" (daily financial summary).</li>
 * <li>Retrieving "All Transactions" lists filtered by date ranges.</li>
 * <li>Fetching specific details for transaction entries.</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ShowAllService {

    private final ModelMapper mapper;
    private final SecurityService securityService;
    private final ReportQueryService reportQueryService;

    // Repositories
    private final InvoiceRepository invoiceRepository;
    private final PaymentInRepository paymentInRepository;
    private final PaymentOutRepository paymentOutRepository;
    private final PurchaseRepository purchaseRepository;
    private final DeliveryChallanRepository deliveryChallanRepository;
    private final SaleReturnRepository saleReturnRepository;
    private final ExpenseRepository expenseRepository;

    /**
     * Retrieves the Day Book for a specific date for the currently logged-in user.
     * The Day Book aggregates all financial movements (Sales, Payments, Purchases, Returns)
     * and calculates the total "Money In" vs "Money Out".
     *
     * @param date The date for which the Day Book is requested.
     * @return A {@link DayBookDto} containing the summary totals and a list of individual transaction items.
     */
    public DayBookDto getDayBookDtoList(LocalDate date) {
        Long userId = securityService.getCurrentUserId();

        // 1. Fetch Data from all repositories for the given date range (start of day to start of next day)
        List<Invoice> invoices = invoiceRepository.findAllByDateBetweenAndUser_Id(
                date, date.plusDays(1), userId);

        List<PaymentIn> paymentIns = paymentInRepository.findAllByPaymentDateBetweenAndUser_Id(
                date, date.plusDays(1), userId);

        List<PaymentOut> paymentOuts = paymentOutRepository.findAllByPaymentDateBetweenAndUser_Id(
                date, date.plusDays(1), userId);

        List<Purchase> purchases = purchaseRepository.findAllByPurchaseDateBetweenAndUser_Id(
                date, date.plusDays(1), userId);

        List<SaleReturn> saleReturns = saleReturnRepository.findAllByDateBetweenAndUserId(
                date, date.plusDays(1), userId);

        List<DeliveryChallan> deliveryChallans = deliveryChallanRepository.findAllByDateBetweenAndUserId(
                date, date.plusDays(1), userId);

        // 2. Calculate Totals using helper method
        BigDecimal totalInvoiceAmt = calculateTotal(invoices, Invoice::getPaidAmount);
        BigDecimal totalPaymentIn = calculateTotal(paymentIns, PaymentIn::getReceivedAmount);
        BigDecimal totalPaymentOut = calculateTotal(paymentOuts, PaymentOut::getPaidAmount);
        BigDecimal totalPurchase = calculateTotal(purchases, Purchase::getTotalAmount);
        BigDecimal totalSaleReturns = calculateTotal(saleReturns, SaleReturn::getAmount);
        BigDecimal totalDeliveryChallans = calculateTotal(deliveryChallans, DeliveryChallan::getAmount);

        // Money In = Sales + Payment In
        BigDecimal moneyIn = totalInvoiceAmt.add(totalPaymentIn);
        // Money Out = Payment Out + Purchases + Returns + Challans
        BigDecimal moneyOut = totalPaymentOut.add(totalPurchase).add(totalSaleReturns).add(totalDeliveryChallans);

        // 3. Create List of DTOs
        // Pass 'true' for Money In (Credit), 'false' for Money Out (Debit)
        List<DayBookItemsDto> allTransactions = new ArrayList<>();

        // Invoice -> Credit (Money In)
        allTransactions.addAll(
                mapToDtoList(invoices,
                        "SALE",
                        Invoice::getGrandTotal,
                        true,
                        inv -> inv.getCustomer().getName() + " - " + inv.getInvoiceNumber(),
                        inv -> inv.getCreatedAt().toLocalTime().format(DateTimeFormatter.ofPattern("hh:mm a")))
        );

        // PaymentIn -> Credit (Money In)
        allTransactions.addAll(
                mapToDtoList(paymentIns,
                        "PAYMENT IN",
                        PaymentIn::getReceivedAmount,
                        true,
                        pi -> pi.getPartyName() + " - " + pi.getReceiptNo(),
                        pi -> pi.getCreatedAt().toLocalTime().format(DateTimeFormatter.ofPattern("hh:mm a"))
                ));

        // PaymentOut -> Debit (Money Out)
        allTransactions.addAll(
                mapToDtoList(paymentOuts,
                        "PAYMENT OUT",
                        PaymentOut::getPaidAmount,
                        false,
                        po -> po.getPartyName() + " - " + po.getReceiptNo(),
                        po -> po.getCreatedAt().toLocalTime().format(DateTimeFormatter.ofPattern("hh:mm a"))
                ));

        // Purchase -> Debit(Money Out)
        allTransactions.addAll(
        mapToDtoList(
                purchases,
                "PURCHASE",
                Purchase::getTotalAmount,
                false,
                pu -> pu.getSupplier().getName() + " - " + pu.getBillNo(),
                pu -> pu.getCreatedAt().toLocalTime().format(DateTimeFormatter.ofPattern("hh:mm a"))
        )
        );


        // Sale Returns -> Debit(Money Out)
        allTransactions.addAll(
                mapToDtoList(saleReturns,
                        "SALE RETURN",
                        SaleReturn::getAmount,
                        false,
                        sr -> sr.getCustomerName() + " - " + sr.getInvoiceNo(),
                        sr -> sr.getCreatedAt().toLocalTime().format(DateTimeFormatter.ofPattern("hh:mm a"))
                )
        );

        // Delivery Challans -> Debit(Money Out)
        allTransactions.addAll(
                mapToDtoList(deliveryChallans,
                        "DELIVERY RETURN",
                        DeliveryChallan::getAmount,
                        false,
                        deliveryChallan -> deliveryChallan.getCustomerName() + " - " + deliveryChallan.getRefNo(),
                        dc -> dc.getCreatedAt().toLocalTime().format(DateTimeFormatter.ofPattern("hh:mm a"))
                )
        );

        // 4. Construct Final Response
        DayBookDto dayBookDto = new DayBookDto();
        dayBookDto.setMoneyIn(moneyIn);
        dayBookDto.setMoneyOut(moneyOut);
        dayBookDto.setTotalAmount(moneyIn.subtract(moneyOut));
        dayBookDto.setDayBookItemsList(allTransactions);

        return dayBookDto;
    }

    /**
     * Retrieves a consolidated list of all transactions (Sales, Payments, Purchases, Expenses)
     * within a specified date range.
     *
     * @param startDate The start date string (expected format: ISO-8601 YYYY-MM-DD).
     * @param endDate   The end date string (expected format: ISO-8601 YYYY-MM-DD).
     * @return An {@link AllTransactionsDto} containing the total counts, balance due, and the transaction list.
     */
    public AllTransactionsDto getAllTransactions(String startDate, String endDate) {
        Long userId = securityService.getCurrentUserId();
        List<AllTransactionsListDto> allTransactionsListDtoList = new ArrayList<>();

        LocalDate start = LocalDate.parse(startDate);
        LocalDate end = LocalDate.parse(endDate);

        // Fetch entities
        List<Invoice> invoices = invoiceRepository.findAllByDateBetweenAndUser_Id(start, end, userId);
        List<PaymentIn> paymentIns = paymentInRepository.findAllByPaymentDateBetweenAndUser_Id(start, end, userId);
        List<PaymentOut> paymentOuts = paymentOutRepository.findAllByPaymentDateBetweenAndUser_Id(start, end, userId);
        List<Purchase> purchases = purchaseRepository.findAllByPurchaseDateBetweenAndUser_Id(start, end, userId);
        List<Expense> expenses = expenseRepository.findAllByExpenseDateBetweenAndUserId(start, end, userId);

        // Map Invoices
        allTransactionsListDtoList.addAll(
                mapTransactionsToDto(
                        invoices,
                        "SALE",
                        Invoice::getInvoiceNumber,
                        inv -> inv.getCustomer() != null ? inv.getCustomer().getName() : "Unknown Customer",
                        Invoice::getGrandTotal,
                        Invoice::getRemainingAmount,
                        Invoice::getDate
                )
        );

        // Map Payment In (dueMapper is null)
        allTransactionsListDtoList.addAll(
                mapTransactionsToDto(
                        paymentIns,
                        "PAYMENT IN",
                        PaymentIn::getReceiptNo,
                        PaymentIn::getPartyName,
                        PaymentIn::getReceivedAmount,
                        null,
                        PaymentIn::getPaymentDate
                )
        );
		
		// Map Payment Out (dueMapper is Null)
        allTransactionsListDtoList.addAll(
                mapTransactionsToDto(
                        paymentOuts,
                        "PAYMENT OUT",
                        PaymentOut::getReceiptNo,
                        PaymentOut::getPartyName,
                        PaymentOut::getPaidAmount,
                        null,
                        PaymentOut::getPaymentDate
                )
        );

        allTransactionsListDtoList.addAll(
                mapTransactionsToDto(
                        purchases,
                        "PURCHASE",
                        Purchase::getBillNo,
                        pr -> pr.getSupplier() != null
                                ? pr.getSupplier().getName()
                                : "Unknown Supplier",
                        Purchase::getTotalAmount,
                        null,
                        Purchase::getPurchaseDate
                )
);


		// Map Expense (nameMapper and dueMapper is Null)
        allTransactionsListDtoList.addAll(
                mapTransactionsToDto(
                        expenses,
                        "EXPENSE",
                        Expense::getExpenseNo,
                        null,
                        Expense::getAmount,
                        null,
                        Expense::getExpenseDate
                )
        );

		// Calculate Totals
        BigDecimal totalSaleAmount = calculateTotal(invoices, Invoice::getPaidAmount);
        BigDecimal totalPaymentInAmount = calculateTotal(paymentIns, PaymentIn::getReceivedAmount);
        BigDecimal totalPaymentOutAmt = calculateTotal(paymentOuts, PaymentOut::getTotalAmount);
        BigDecimal totalPurchaseAmt = calculateTotal(purchases, Purchase::getTotalAmount);
        BigDecimal totalExpenseAmt = calculateTotal(expenses, Expense::getAmount);

        BigDecimal dueSaleAmount = calculateTotal(invoices, Invoice::getRemainingAmount);

		// Constant Result Dto
        AllTransactionsDto allTransactionsDto = new AllTransactionsDto();
        allTransactionsDto.setNoOfTxns((long) (invoices.size() + paymentIns.size() + paymentOuts.size() + purchases.size() + expenses.size()));
        allTransactionsDto.setBalanceDue(dueSaleAmount);
		// Formula: Sales + PaymentIn - (PayemntOut + Expenses + Purchases)
        allTransactionsDto.setTotalAmount(totalSaleAmount.add(totalPaymentInAmount).subtract(totalPaymentOutAmt).subtract(totalExpenseAmt).subtract(totalPurchaseAmt));
        allTransactionsDto.setTransactions(allTransactionsListDtoList);

        return allTransactionsDto;

    }

    /**
     * Retrieves the details of a specific day book entry based on its ID and transaction type.
     * Routes to either ReportService for sales or internal helper for payments.
     *
     * @param id   The database ID of the entry.
     * @param type The type string (e.g., "SALE", "PAYMENT IN").
     * @return An object containing the details (structure depends on type).
     */
    public Object getDayBookDetailsById(Long id, String type) {
        return "SALE".equalsIgnoreCase(type) ?
                reportQueryService.getDetailedSalesReport(id) :
                getPaymentById(id, type);
    }

    // --- Helper Functions ---

   /**
     * Generic helper to calculate the total amount from a list of objects.
     * Handles null values by defaulting to BigDecimal.ZERO.
     *
     * @param list         The list of objects.
     * @param amountMapper Function to extract the BigDecimal amount from the object.
     * @param <T>          The type of the objects.
     * @return The sum of amounts.
     */
    private <T> BigDecimal calculateTotal(List<T> list, Function<T, BigDecimal> amountMapper) {
        return list.stream()
                .map(amountMapper)
                .map(val -> val != null ? val : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * Maps a list of entities to {@link DayBookItemsDto}, categorizing them as Money In or Money Out.
     *
     * @param list         List of entities to map.
     * @param type         A string constant representing the transaction type.
     * @param amountMapper Function to extract amount.
     * @param isMoneyIn    True if this is a Credit transaction, False if Debit.
     * @param titleMapper  Function to generate the display title.
     * @param timeMapper   Function to generate the display time.
     * @param <T>          Type of the entity.
     * @return List of {@link DayBookItemsDto}.
     */
    private <T> List<DayBookItemsDto> mapToDtoList(
            List<T> list,
            String type,
            Function<T, BigDecimal> amountMapper,
            boolean isMoneyIn,
            Function<T, String> titleMapper,
            Function<T, String> timeMapper
    ) {
        return list.stream()
                .map(item -> {
                    BigDecimal amount = amountMapper.apply(item);
                    String title = titleMapper.apply(item);
                    String time = timeMapper.apply(item);

                    // Ternary operator to decide where to place the amount
                    return new DayBookItemsDto(
                            title,
                            type,
                            isMoneyIn ? amount : null,  // Set Credit field
                            isMoneyIn ? null : amount,  // Set Debit field
                            time
                    );
                })
                .toList();
    }

	/**
     * Generic helper to map entities to {@link AllTransactionsListDto}.
     * <p>
     * <strong>Note:</strong> Contains null-safety checks for {@code nameMapper} and {@code dueMapper},
     * as some transaction types (like Expenses) do not have party names or due amounts.
     * </p>
     *
     * @param list       List of entities.
     * @param txnType    String constant for transaction type.
     * @param idMapper   Function to extract ID.
     * @param nameMapper Function to extract Party Name (can be null).
     * @param amtMapper  Function to extract Amount.
     * @param dueMapper  Function to extract Due Amount (can be null).
     * @param datemapper Function to extract Date.
     * @param <T>        Type of entity.
     * @return List of {@link AllTransactionsListDto}.
     */
    private <T> List<AllTransactionsListDto> mapTransactionsToDto(
            List<T> list,
            String txnType,
            Function<T, String> idMapper,
            Function<T, String> nameMapper,
            Function<T, BigDecimal> amtMapper,
            Function<T, BigDecimal> dueMapper,
            Function<T, LocalDate> datemapper
    ) {
        return list.stream()
                .map(
                        item -> {
                            String id = idMapper.apply(item);

                            // Safe Apply: Check if mapper is null before applying
                            String name = (nameMapper != null) ? nameMapper.apply(item) : "Party Name";

                            BigDecimal amount = amtMapper.apply(item);

                            // Null Check: Check if dueMapper is null. If so, default to ZERO or null.
                            BigDecimal due = (dueMapper != null) ? dueMapper.apply(item) : BigDecimal.ZERO;

                            LocalDate date = datemapper.apply(item);

                            return new AllTransactionsListDto(
                                    id,
                                    date,
                                    name,
                                    txnType,
                                    amount,
                                    due
                            );
                        }
                )
                .toList();
    }
	
	/**
     * Retrieves a payment entity (In or Out) by ID and maps it to a unified {@link PaymentDTO}.
     *
     * @param id          The payment ID.
     * @param paymentType The payment mode string ("IN" or "OUT").
     * @return The mapped {@link PaymentDTO}.
     * @throws IllegalArgumentException if the payment type is invalid.
     */
    private PaymentDTO getPaymentById(Long id, String paymentType) {
        PaymentService.PaymentMode type;
        try {
            type = PaymentService.PaymentMode.valueOf(paymentType);	// Expects "IN" or "OUT" (delivered from parameter 'paymentType')
        } catch (IllegalArgumentException e) {
            // Fallback logic if the string is "PAYMENT IN" instead of "IN"
            if(paymentType.contains("IN")) type = PaymentService.PaymentMode.IN;
            else if(paymentType.contains("OUT")) type = PaymentService.PaymentMode.OUT;
			else throw new IllegalArgumentException("Invalid payment mode: " + paymentType);
        }

        switch (type) {
            case IN -> {
                return fetchPaymentIn(id);
            }
            case OUT -> {
                return fetchPaymentOut(id);
            }
        }
        throw new IllegalArgumentException("Unknown payment type: " + paymentType);
    }

    /**
     * Fetches a PaymentIn entity and maps it to DTO.
     * @param id ID of the PaymentIn.
     * @return PaymentDTO.
     */
    private PaymentDTO fetchPaymentIn(Long id) {
        PaymentIn payment = paymentInRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Payment IN record not found for id : " + id));
        PaymentDTO paymentDTO = mapper.map(payment, PaymentDTO.class);
        paymentDTO.setAmount(payment.getReceivedAmount());
        return paymentDTO;
    }

    /**
     * Fetches a PaymentOut entity and maps it to DTO.
     * @param id ID of the PaymentOut.
     * @return PaymentDTO.
     */
    private PaymentDTO fetchPaymentOut(Long id) {
        PaymentOut payment = paymentOutRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Payment OUT record not found for id : " + id));
        PaymentDTO paymentDTO = mapper.map(payment, PaymentDTO.class);
        paymentDTO.setAmount(payment.getPaidAmount());
        return paymentDTO;
    }


}
