package com.example.gstapp.controller.accounting;

import com.example.gstapp.dto.accounting.GstCalculateRequest;
import com.example.gstapp.dto.accounting.GstCalculateResponse;
import com.example.gstapp.dto.accounting.GstFilingDTO;
import com.example.gstapp.service.accounting.GstService;
import com.example.gstapp.service.authentication.SecurityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/gst")
@RequiredArgsConstructor
public class GstFilingController {

    private final GstService gstService;
    private final SecurityService securityService;

    // POST /api/v1/gst/calculate
    @PostMapping("/calculate")
    public GstCalculateResponse calculateGst(@RequestBody GstCalculateRequest request) {
        log.info("Calculating GST for request: {}", request);
        return gstService.calculateGst(request);
    }

    // POST /api/v1/gst/eway-bill
    @PostMapping("/eway-bill")
    public String generateEwayBill(@RequestParam Long invoiceId) {
        Long userId = securityService.getCurrentUserId();
        log.info("Generating eway bill for userId={}, invoiceId={}", userId, invoiceId);
        return gstService.generateEwayBill(userId, invoiceId);
    }

    // GET /api/v1/gst/filing?period=2025-09
    @GetMapping("/filing")
    public GstFilingDTO getFiling(@RequestParam String period) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting GST filing for userId={}, period={}", userId, period);
        return gstService.getGstFiling(userId, period);
    }
}
