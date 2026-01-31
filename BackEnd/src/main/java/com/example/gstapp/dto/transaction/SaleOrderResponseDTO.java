package com.example.gstapp.dto.transaction;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SaleOrderResponseDTO {

    private Long id;
    private String refNo;
    private String refPrefix;
    private Long quotationId;
    private String customerName;
    private String phoneNumber;
    private BigDecimal customerBalance;
    private BigDecimal amount;
    private BigDecimal advanceAmount;
    private BigDecimal balanceDue;
    private String paymentType;
    private String stateOfSupply;
    private LocalDate dueDate;
    private String description;

    @JsonDeserialize(using = Base64ByteArrayDeserializer.class)
    @JsonSerialize(using = Base64ByteArraySerializer.class)
    private byte[] image;

    private LocalDate date;
    private Long userId;
    private List<SaleOrderItemResponseDTO> items;
    private Date createdAt;
    private Date updatedAt;

}

