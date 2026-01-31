package com.example.gstapp.controller.report;

import com.example.gstapp.dto.report.SalesReportRequest;
import com.example.gstapp.dto.report.SalesReportResponse;
import com.example.gstapp.service.invoice.InvoiceReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/sale-report")
@CrossOrigin(origins = "*", allowedHeaders = "*")
@RequiredArgsConstructor
public class SaleReportController {

    private final InvoiceReportService service;

    @PostMapping("/get-report")
    public ResponseEntity<SalesReportResponse> getReport(@RequestBody SalesReportRequest request) {

        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String username = auth.getName(); // OR email

            SalesReportResponse response = service.getSaleReport(username, request);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/report")
    public ResponseEntity<SalesReportResponse> getSaleReportByParams(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "ALL") String transactionType,
            @RequestParam(defaultValue = "ALL_PARTY") String partyFilter) {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String username = auth.getName();

            SalesReportRequest request = new SalesReportRequest(
                    startDate, endDate, transactionType, partyFilter);

            SalesReportResponse response = service.getSaleReport(username, request);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/report/current-month")
    public ResponseEntity<SalesReportResponse> getCurrentMonthReport() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String username = auth.getName();
    
            SalesReportResponse response = service.getCurrentMonthReport(username);
            return ResponseEntity.ok(response);
    
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
}
