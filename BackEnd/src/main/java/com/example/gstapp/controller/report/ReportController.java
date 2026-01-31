package com.example.gstapp.controller.report;

import com.example.gstapp.dto.report.*;
import com.example.gstapp.model.report.DetailedReportDto;
import com.example.gstapp.service.report.AdvancedReportService;
import com.example.gstapp.service.report.ReportCommandService;
import com.example.gstapp.service.report.ReportQueryService;
import com.example.gstapp.service.authentication.SecurityService;
import io.swagger.v3.oas.annotations.Operation;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
public class ReportController {

    private final AdvancedReportService advancedReportService;
    private final SecurityService securityService;

    private final ReportQueryService reportQueryService;
    private final ReportCommandService reportCommandService;

    /**
     * This endpoint is used to get the detailed report of an invoice.
     *
     * @param id The id of the invoice.
     * @return A detailed report of the invoice.
     */
    @GetMapping("/{id}")
    @Operation(summary = "Get Detailed Report", description = "Get Detailed Report")
    public ResponseEntity<DetailedReportDto> getReportDetails(@PathVariable Long id) {
        log.info("GET /api/v1/reports/{} - Fetching detailed report for invoice", id);
        return ResponseEntity.ok(reportQueryService.getDetailedSalesReport(id));
    }

    /**
     * This endpoint is used to update the details of an invoice.
     *
     * @param id        The id of the invoice.
     * @param reportDto The new details of the invoice.
     * @return A map containing a message indicating the result of the operation.
     */
    @PatchMapping("/{id}")
    @Operation(summary = "Update Report", description = "Update Sales Report for current user")
    public ResponseEntity<Map<String, String>> updateDetails(@PathVariable Long id, @RequestBody DetailedReportDto reportDto) {
        Long userId = securityService.getCurrentUserId();
        log.info("PATCH /api/v1/reports/{} - Updating report for invoice", id);
        return ResponseEntity.ok(reportCommandService.updateSaleReport(id, reportDto, userId));
    }

    /**
     * This endpoint is used to delete an invoice.
     *
     * @param id The id of the invoice to be deleted.
     * @return A map containing a message indicating the result of the operation.
     */
    @DeleteMapping("/{id}")
    @Operation(summary = "Delete Report", description = "Delete Sales Report for current user")
    public ResponseEntity<Map<String, String>> deleteReportDetails(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("DELETE /api/v1/reports/{} - Deleting report for invoice of user {}", id, userId);
        return ResponseEntity.ok(reportCommandService.deleteSaleReport(id, userId));
    }

    // ==================== ADVANCED REPORTS ====================

    @GetMapping("/aging")
    @Operation(summary = "Get Aging Report", description = "Get aging analysis for receivables/payables")
    public ResponseEntity<List<AgingReportDTO>> getAgingReport(
            @RequestParam(required = false) String partyType) {
        Long userId = securityService.getCurrentUserId();
        return ResponseEntity.ok(advancedReportService.getAgingReport(userId, partyType));
    }

    @GetMapping("/stock-valuation")
    @Operation(summary = "Get Stock Valuation Report", description = "Get current stock valuation")
    public ResponseEntity<List<StockValuationReportDTO>> getStockValuationReport() {
        Long userId = securityService.getCurrentUserId();
        return ResponseEntity.ok(advancedReportService.getStockValuationReport(userId));
    }

    @GetMapping("/item-movement")
    @Operation(summary = "Get Item Movement Report", description = "Get item movement analysis")
    public ResponseEntity<List<ItemMovementReportDTO>> getItemMovementReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        Long userId = securityService.getCurrentUserId();
        return ResponseEntity.ok(advancedReportService.getItemMovementReport(userId, startDate, endDate));
    }

    @GetMapping("/customer-wise-sales")
    @Operation(summary = "Get Customer-wise Sales Report", description = "Get sales breakdown by customer")
    public ResponseEntity<List<CustomerWiseSalesReportDTO>> getCustomerWiseSalesReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        Long userId = securityService.getCurrentUserId();
        return ResponseEntity.ok(advancedReportService.getCustomerWiseSalesReport(userId, startDate, endDate));
    }

    @GetMapping("/supplier-wise-purchase")
    @Operation(summary = "Get Supplier-wise Purchase Report", description = "Get purchase breakdown by supplier")
    public ResponseEntity<List<SupplierWisePurchaseReportDTO>> getSupplierWisePurchaseReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        Long userId = securityService.getCurrentUserId();
        return ResponseEntity.ok(advancedReportService.getSupplierWisePurchaseReport(userId, startDate, endDate));
    }

    @GetMapping("/tax")
    @Operation(summary = "Get Tax Report", description = "Get tax breakdown by type and rate")
    public ResponseEntity<List<TaxReportDTO>> getTaxReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        Long userId = securityService.getCurrentUserId();
        return ResponseEntity.ok(advancedReportService.getTaxReport(userId, startDate, endDate));
    }

    @GetMapping("/commission")
    @Operation(summary = "Get Commission Report", description = "Get commission details")
    public ResponseEntity<List<CommissionReportDTO>> getCommissionReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        Long userId = securityService.getCurrentUserId();
        return ResponseEntity.ok(advancedReportService.getCommissionReport(userId, startDate, endDate));
    }

    @GetMapping("/expense-category")
    @Operation(summary = "Get Expense Category Report", description = "Get expense breakdown by category")
    public ResponseEntity<List<ExpenseCategoryReportDTO>> getExpenseCategoryReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        try {
            Long userId = securityService.getCurrentUserId();
            log.info("Fetching expense category report for userId={}, startDate={}, endDate={}", userId, startDate, endDate);
            List<ExpenseCategoryReportDTO> result = advancedReportService.getExpenseCategoryReport(userId, startDate, endDate);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Error fetching expense category report: {}", e.getMessage(), e);
            throw e;
        }
    }

    @GetMapping("/payment-mode")
    @Operation(summary = "Get Payment Mode Report", description = "Get payment breakdown by mode")
    public ResponseEntity<List<PaymentModeReportDTO>> getPaymentModeReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        try {
            Long userId = securityService.getCurrentUserId();
            log.info("Fetching payment mode report for userId={}, startDate={}, endDate={}", userId, startDate, endDate);
            List<PaymentModeReportDTO> result = advancedReportService.getPaymentModeReport(userId, startDate, endDate);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Error fetching payment mode report: {}", e.getMessage(), e);
            throw e;
        }
    }

    @GetMapping("/credit-period")
    @Operation(summary = "Get Credit Period Analysis", description = "Get credit period analysis")
    public ResponseEntity<List<CreditPeriodAnalysisDTO>> getCreditPeriodAnalysis() {
        Long userId = securityService.getCurrentUserId();
        return ResponseEntity.ok(advancedReportService.getCreditPeriodAnalysis(userId));
    }

    @GetMapping("/top-selling-items")
    @Operation(summary = "Get Top Selling Items Report", description = "Get top selling items")
    public ResponseEntity<List<TopSellingItemsReportDTO>> getTopSellingItemsReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Integer limit) {
        try {
            Long userId = securityService.getCurrentUserId();
            log.info("Fetching top selling items report for userId={}, startDate={}, endDate={}, limit={}", userId, startDate, endDate, limit);
            List<TopSellingItemsReportDTO> result = advancedReportService.getTopSellingItemsReport(userId, startDate, endDate, limit);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Error fetching top selling items report: {}", e.getMessage(), e);
            throw e;
        }
    }

    @GetMapping("/slow-moving-items")
    @Operation(summary = "Get Slow Moving Items Report", description = "Get slow moving items analysis")
    public ResponseEntity<List<SlowMovingItemsReportDTO>> getSlowMovingItemsReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        try {
            Long userId = securityService.getCurrentUserId();
            log.info("Fetching slow moving items report for userId={}, startDate={}, endDate={}", userId, startDate, endDate);
            List<SlowMovingItemsReportDTO> result = advancedReportService.getSlowMovingItemsReport(userId, startDate, endDate);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Error fetching slow moving items report: {}", e.getMessage(), e);
            throw e;
        }
    }

    @GetMapping("/stock-summary-by-category")
    @Operation(summary = "Get Stock Summary by Category", description = "Get stock summary grouped by category")
    public ResponseEntity<List<StockSummaryByCategoryDTO>> getStockSummaryByCategory() {
        Long userId = securityService.getCurrentUserId();
        return ResponseEntity.ok(advancedReportService.getStockSummaryByCategory(userId));
    }

    @GetMapping("/sales-comparison")
    @Operation(summary = "Get Sales Comparison Report", description = "Get period-wise sales comparison")
    public ResponseEntity<List<SalesComparisonReportDTO>> getSalesComparisonReport(
            @RequestParam(required = false) List<String> periods) {
        try {
            Long userId = securityService.getCurrentUserId();
            log.info("Fetching sales comparison report for userId={}, periods={}", userId, periods);
            List<SalesComparisonReportDTO> result = advancedReportService.getSalesComparisonReport(userId, periods);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Error fetching sales comparison report: {}", e.getMessage(), e);
            throw e;
        }
    }

    @GetMapping("/margin-analysis")
    @Operation(summary = "Get Margin Analysis Report", description = "Get profit margin analysis")
    public ResponseEntity<List<MarginAnalysisReportDTO>> getMarginAnalysisReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        try {
            Long userId = securityService.getCurrentUserId();
            log.info("Fetching margin analysis report for userId={}, startDate={}, endDate={}", userId, startDate, endDate);
            List<MarginAnalysisReportDTO> result = advancedReportService.getMarginAnalysisReport(userId, startDate, endDate);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Error fetching margin analysis report: {}", e.getMessage(), e);
            throw e;
        }
    }

    @GetMapping("/cash-flow")
    @Operation(summary = "Get Cash Flow Report", description = "Get daily cash flow statement")
    public ResponseEntity<List<CashFlowReportDTO>> getCashFlowReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        Long userId = securityService.getCurrentUserId();
        return ResponseEntity.ok(advancedReportService.getCashFlowReport(userId, startDate, endDate));
    }

    @GetMapping("/bank-reconciliation")
    @Operation(summary = "Get Bank Reconciliation Report", description = "Get bank reconciliation statement")
    public ResponseEntity<List<BankReconciliationReportDTO>> getBankReconciliationReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate statementDate) {
        Long userId = securityService.getCurrentUserId();
        return ResponseEntity.ok(advancedReportService.getBankReconciliationReport(userId, statementDate));
    }
}
