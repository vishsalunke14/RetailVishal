package com.example.gstapp.service.report;

import com.example.gstapp.exception.InvoiceNotFoundException;
import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.invoice.Invoice;
import com.example.gstapp.model.invoice.InvoiceItem;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.report.DetailedReportDto;
import com.example.gstapp.model.report.ReportItemsDto;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.invoice.InvoiceRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;


/**
 * Service class for generating reports and managing Invoice updates via DTOs.
 * Handles the business logic for bridging the gap between Report DTOs and Invoice Entities.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ReportService {

    private final UserRepository userRepository;
    private final InvoiceRepository invoiceRepository;
    private final CustomerRepository customerRepository;


    /**
     * Retrieves a detailed report for a specific invoice.
     * <p>
     * Uses {@code findByIdWithDetails} to fetch the entire object graph
     * in a single SQL query (Invoice -> Customer -> Items -> Product).
     * </p>
     *
     * @param id The unique identifier of the Invoice.
     * @return DetailedReportDto flattened data for the report.
     * @throws InvoiceNotFoundException if the invoice does not exist.
     */
    @Transactional(readOnly = true)
    public DetailedReportDto getDetailedSalesReport(Long id) {
        log.debug("Fetching detailed report for invoice ID: {}", id);

        // 1. Optimized Fetch
        Invoice invoice = invoiceRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new InvoiceNotFoundException("Invoice not found with ID: " + id));

        // 2. Map Items (Entity -> DTO)
        List<ReportItemsDto> itemDtos = Optional.ofNullable(invoice.getItems())
                .orElse(Collections.emptyList())
                .stream()
                .map(this::mapToItemDto)
                .toList();

        // 3. Handle Null Customer
        boolean customerInfoCheck = (invoice.getCustomer() != null);
        String customerName = customerInfoCheck ? invoice.getCustomer().getName() : "Unknown";
        String customerPhone = customerInfoCheck ? invoice.getCustomer().getPhone() : "N/A";
        String customerEmail = customerInfoCheck ? invoice.getCustomer().getEmail() : "N/A";
        BigDecimal customerBalance = customerInfoCheck ? invoice.getCustomer().getBalance() : BigDecimal.ZERO;

        // 4. Construct Final DTO
        return new DetailedReportDto(
                invoice.getInvoiceNumber(),
                invoice.getDate(),
                customerName,
                customerPhone,
                customerEmail,
                customerBalance,
                invoice.getGrandTotal(),
                invoice.getPaidAmount(),
                invoice.getRemainingAmount(),
                invoice.getStatus(),
                invoice.getSupplyState(),
                invoice.getDescription(),
                itemDtos
        );
    }

    /**
     * Partially updates an invoice based on non-null fields in the DTO.
     *
     * @param invoiceId The ID of the invoice to update.
     * @param dto       The data transfer object containing updated values.
     * @return The updated Invoice entity.
     */
    @Transactional
    public Map<String, String> updateSalesReport(Long invoiceId, DetailedReportDto dto, Long userId) {
        log.info("Request to update invoice ID: {}", invoiceId);

        // 1. Find Details for database
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found for userId : " + userId));

        Invoice existingInvoice = invoiceRepository.findByIdAndUser_Id(invoiceId, user.getId())
                .orElseThrow(() -> new InvoiceNotFoundException("Invoice not found: " + invoiceId));

        // 2. Manually update simple fields
        updateInvoiceFields(existingInvoice, dto);

        // 3. Handle Customer Relationship
        if (!dto.getCustomerName().isEmpty()) {
            Customer customer = customerRepository.findByName(dto.getCustomerName())
                    .orElseThrow(() -> new EntityNotFoundException("Customer not found with name: " + dto.getCustomerName()));
            existingInvoice.setCustomer(customer);
        }

        log.info("Updated Invoice with id : {}", invoiceId);

        // 4. Save updated data to database
        invoiceRepository.save(existingInvoice);
        return Map.of("Message", "Invoice Updated Successfully");
    }

    /**
     * Deletes an invoice for a specific user.
     *
     * @param invoiceId The ID of the invoice to delete.
     * @param userId    The ID of the user who owns the invoice.
     * @return A map containing a success message.
     */
    @Transactional
        public Map<String, String> deleteSalesReport(Long invoiceId, Long userId) {
        log.info("Deleting invoice with Id : {}", invoiceId);

        // 1. Fetch info
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found for userId : " + userId));

        Invoice invoice = invoiceRepository.findByIdAndUser_Id(invoiceId, user.getId())
                .orElseThrow(() -> new InvoiceNotFoundException("Invoice Not Found with Id : " + invoiceId + " for user with Id : " + userId));

        // 2. Delete fetched info from table
        invoiceRepository.delete(invoice);

        log.info("Deleted invoice with id : {} ", invoice.getId());
        return Map.of("Message", "Invoice Deleted");
    }

    /**
     * Helper function that maps a single InvoiceItem entity to a ReportItemsDto.
     * Safely handles null product references.
     */
    private ReportItemsDto mapToItemDto(InvoiceItem item) {
        log.info("Calling mapToItemDto helper method");
        BigDecimal discount = item.getItem() != null ?
                item.getItem().getDiscountType() == "AMOUNT"
                        ? item.getItem().getDiscountAmount()
                        : item.getItem().getDiscountPercentage()
                : BigDecimal.ZERO;

        // Map Data to ReportItemsDto
        return new ReportItemsDto(
                item.getItemName(),
                item.getQuantity(),
                item.getPrice(),
                item.getTax(),
                discount
        );
    }

    /**
     * Helper function that manually updates fields in the Invoice Entity if the DTO field is not null.
     */
    private void updateInvoiceFields(Invoice invoice, DetailedReportDto dto) {
        log.info("Calling updateInvoiceFields helper method");

        // Null Check before updating values
        if (dto.getInvoiceNo() != null) {
            invoice.setInvoiceNumber(dto.getInvoiceNo());
        }
        if (dto.getDate() != null) {
            invoice.setDate(dto.getDate());
        }
        if (dto.getTotalAmount() != null) {
            invoice.setGrandTotal(dto.getTotalAmount());
        }
        if (dto.getReceivedAmount() != null) {
            invoice.setPaidAmount(dto.getReceivedAmount());
        }
        if (dto.getDueBalance() != null) {
            invoice.setRemainingAmount(dto.getDueBalance());
        }
        if (dto.getPaymentType() != null) {
            invoice.setStatus(dto.getPaymentType());
        }
        if (dto.getSupplyState() != null) {
            invoice.setSupplyState(dto.getSupplyState());
        }
        if (dto.getDescription() != null) {
            invoice.setDescription(dto.getDescription());
        }
    }
}
