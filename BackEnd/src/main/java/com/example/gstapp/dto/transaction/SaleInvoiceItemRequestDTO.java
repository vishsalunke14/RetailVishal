package com.example.gstapp.dto.transaction;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SaleInvoiceItemRequestDTO {

    private Long itemId;
    private String itemName;

    @NotNull(message = "Quantity is required")
    @Positive(message = "Quantity must be greater than 0")
    private BigDecimal quantity;

    private BigDecimal returnedQuantity;
    private String unit;

    @NotNull(message = "Rate is required")
    @Positive(message = "Rate must be greater than 0")
    private BigDecimal rate;

    private Boolean taxIncluded;
    private BigDecimal amount;
    private String description;

    @JsonDeserialize(using = Base64ByteArrayDeserializer.class)
    @JsonSerialize(using = Base64ByteArraySerializer.class)
    private byte[] image;

    @JsonDeserialize(using = Base64ByteArrayDeserializer.class)
    @JsonSerialize(using = Base64ByteArraySerializer.class)
    private byte[] document;

}

