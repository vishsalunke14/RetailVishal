package com.example.gstapp.dto.transaction;

import lombok.Data;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class SaleInvoiceDTO {

    private Long id;
    private String refNo;
    private String refPrefix;
    private Long deliveryChallanId;
    private String status; // "CASH" or "CREDIT"
    private String customerName;
    private String phoneNumber;
    private BigDecimal amount; // TotalAmount
    private BigDecimal receivedAmount; // Only for CREDIT
    private BigDecimal balanceDue; // Only for CREDIT
    private String paymentType;
    private String stateOfSupply;
    private String description;

    @JsonDeserialize(using = Base64ByteArrayDeserializer.class)
    @JsonSerialize(using = Base64ByteArraySerializer.class)
    private byte[] image; // Document > 5MB

    private LocalDate date;
    private LocalDate dueDate;
    private Long userId;
    private List<SaleInvoiceItemDTO> items;

}

