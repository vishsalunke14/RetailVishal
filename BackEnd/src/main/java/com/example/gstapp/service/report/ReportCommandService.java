package com.example.gstapp.service.report;

import com.example.gstapp.exception.AppException;
import com.example.gstapp.exception.InvoiceNotFoundException;
import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.invoice.Invoice;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.report.DetailedReportDto;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.invoice.InvoiceRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReportCommandService {

    private final UserRepository userRepository;
    private final InvoiceRepository invoiceRepository;
    private final CustomerRepository customerRepository;

    @Transactional
    public Map<String, String> updateSaleReport(Long invoiceId, DetailedReportDto detailedReportDto, Long userId) {
        log.info("Request to update sale report for invoice {}", invoiceId);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + userId));

        Invoice existingInvoice = invoiceRepository.findByIdAndUser_Id(invoiceId, user.getId())
                .orElseThrow(() -> new InvoiceNotFoundException("Invoice not found: " + invoiceId));

        updateInvoiceFields(existingInvoice, detailedReportDto);

        if (detailedReportDto.getCustomerName() != null && !detailedReportDto.getCustomerName().isEmpty()) {
            Customer customer = customerRepository.findByName(detailedReportDto.getCustomerName())
                    .orElseThrow(() -> new EntityNotFoundException("Customer not found: " + detailedReportDto.getCustomerName()));
            existingInvoice.setCustomer(customer);
        }

        invoiceRepository.save(existingInvoice);
        return Map.of("Message", "Invoice Updated Successfully");
    }

    @Transactional
    public Map<String, String> deleteSaleReport(Long invoiceId, Long userId) {
        try {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new EntityNotFoundException("User not found: " + userId));

            Invoice invoice = invoiceRepository.findByIdAndUser_Id(invoiceId, user.getId())
                    .orElseThrow(() -> new InvoiceNotFoundException("Invoice Not Found: " + invoiceId));

            invoiceRepository.delete(invoice);
            return Map.of("Message", "Invoice Deleted");
        } catch (AppException e) {
            log.error("Error while deleting sale report for invoice {} with error msg: {}", invoiceId, e.getMessage());
            throw e;
        }

    }

    private void updateInvoiceFields(Invoice invoice, DetailedReportDto dto) {
        if (dto.getInvoiceNo() != null) invoice.setInvoiceNumber(dto.getInvoiceNo());
        if (dto.getDate() != null) invoice.setDate(dto.getDate());
        if (dto.getTotalAmount() != null) invoice.setGrandTotal(dto.getTotalAmount());
        if (dto.getReceivedAmount() != null) invoice.setPaidAmount(dto.getReceivedAmount());
        if (dto.getDueBalance() != null) invoice.setRemainingAmount(dto.getDueBalance());
        if (dto.getPaymentType() != null) invoice.setStatus(dto.getPaymentType());
        if (dto.getSupplyState() != null) invoice.setSupplyState(dto.getSupplyState());
        if (dto.getDescription() != null) invoice.setDescription(dto.getDescription());
    }

}
