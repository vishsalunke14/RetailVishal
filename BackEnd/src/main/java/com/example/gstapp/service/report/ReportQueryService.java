package com.example.gstapp.service.report;

import com.example.gstapp.exception.InvoiceNotFoundException;
import com.example.gstapp.model.invoice.Invoice;
import com.example.gstapp.model.report.DetailedReportDto;
import com.example.gstapp.repository.invoice.InvoiceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReportQueryService {

    private final InvoiceRepository invoiceRepository;
    private final ReportMapper reportMapper;

    /**
     * Fetch single detailed report.
     */
    public DetailedReportDto getDetailedSalesReport(Long id) {
        log.debug("Fetching detailed sales report for invoice ID: {}", id);
        Invoice invoices = invoiceRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new InvoiceNotFoundException("Invoice not found with ID: " + id));
        return reportMapper.toDetailedReportDto(invoices);
    }

}
