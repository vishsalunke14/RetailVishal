package com.example.gstapp.dto.invoice;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class InvoiceRequest {

    public Long userId;
    //  public Long customerId;
    public String invoiceNumber;
    public LocalDate date;
    private String customerName;
    private String customerPhone;
    private String customerEmail;
    private String supplyState;
    private String description;
    // public LocalDate dueDate;
    public List<InvoiceItemRequest> items;
    public String status;
    public BigDecimal paidAmount;

}
