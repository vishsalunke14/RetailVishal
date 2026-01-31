package com.example.gstapp.service.accounting;

import com.example.gstapp.dto.accounting.GstCalculateRequest;
import com.example.gstapp.dto.accounting.GstCalculateResponse;
import com.example.gstapp.dto.accounting.GstFilingDTO;
import com.example.gstapp.dto.invoice.InvoiceItemDTO;
import com.example.gstapp.dto.invoice.InvoiceRequest;
import com.example.gstapp.model.customer.Customer;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class GstService {

    // GST Calculation
	public GstCalculateResponse calculateGst(GstCalculateRequest request) {
	    GstCalculateResponse response = new GstCalculateResponse();

	    BigDecimal taxableValue = BigDecimal.ZERO;
	    BigDecimal totalTax = BigDecimal.ZERO;
	    Map<String, BigDecimal> taxBreakdown = new HashMap<>();

	    if (request.getItems() != null) {
	        for (var item : request.getItems()) {
	            BigDecimal itemTotal = item.getPrice().multiply(item.getQuantity());
	            taxableValue = taxableValue.add(itemTotal);

	            BigDecimal itemTax = itemTotal.multiply(item.getTax().divide(BigDecimal.valueOf(100)));
	            totalTax = totalTax.add(itemTax);

	            // Split 50-50 into CGST & SGST
	            BigDecimal cgst = itemTax.divide(BigDecimal.valueOf(2));
	            BigDecimal sgst = itemTax.divide(BigDecimal.valueOf(2));

	            taxBreakdown.merge("CGST", cgst, BigDecimal::add);
	            taxBreakdown.merge("SGST", sgst, BigDecimal::add);
	        }
	    }

	    response.setTaxableValue(taxableValue.doubleValue());
	    response.setTotalTax(totalTax.doubleValue());

	    // Convert BigDecimal map to Double map for response
	    Map<String, Double> taxBreakdownDouble = taxBreakdown.entrySet().stream()
	            .collect(Collectors.toMap(Map.Entry::getKey, e -> e.getValue().doubleValue()));

	    response.setTaxBreakdown(taxBreakdownDouble);

	    return response;
	}


    // Dummy eWay Bill generation (real-world this integrates external API)
    public String generateEwayBill(Long userId, Long invoiceId) {
        return "EWAY-" + userId + "-" + invoiceId + "-" + System.currentTimeMillis();
    }

    // GST Filing summary
    public GstFilingDTO getGstFiling(Long userId, String period) {
        GstFilingDTO filing = new GstFilingDTO();
        filing.setId(1L);
        filing.setUserId(userId);
        filing.setPeriod(period);
        filing.setTotalSales(50000.0);
        filing.setTotalTax(9000.0);
        filing.setFilingStatus("PENDING");
        return filing;
    }
    public GstCalculateRequest mapFromInvoiceRequest(InvoiceRequest req, Customer customer) {
        GstCalculateRequest gstReq = new GstCalculateRequest();
        gstReq.setUserId(req.getUserId());
        gstReq.setCustomerId(customer != null ? customer.getId() : null);

        List<InvoiceItemDTO> gstItems = req.getItems().stream()
            .map(i -> {
                InvoiceItemDTO dto = new InvoiceItemDTO();
                dto.setItemName(i.getItemName());
                dto.setQuantity(i.getQuantity() != null ? i.getQuantity() : BigDecimal.ZERO);
                dto.setPrice(i.getUnitPrice() != null ? i.getUnitPrice() : BigDecimal.ZERO);
                dto.setTax(i.getTaxRate() != null ? i.getTaxRate() : BigDecimal.ZERO);
                return dto;
            })
            .collect(Collectors.toList());

        gstReq.setItems(gstItems);
        return gstReq;
    }





}
