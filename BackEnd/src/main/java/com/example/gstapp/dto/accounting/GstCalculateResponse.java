package com.example.gstapp.dto.accounting;

import lombok.Data;
import java.util.Map;

@Data
public class GstCalculateResponse {

    private Double taxableValue;
    private Double totalTax;
    private Map<String, Double> taxBreakdown; // e.g., CGST->x, SGST->y
}
