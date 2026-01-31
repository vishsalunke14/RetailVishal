package com.example.gstapp.dto.transaction;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryChallanRequestDTO {

    private String refNo;
    private String refPrefix;

    @NotBlank(message = "Customer name is required")
    private String customerName;

    private BigDecimal amount;
    private String stateOfSupply;
    private String description;

    @JsonDeserialize(using = Base64ByteArrayDeserializer.class)
    @JsonSerialize(using = Base64ByteArraySerializer.class)
    private byte[] image;

    @NotNull(message = "Date is required")
    private LocalDate date;

    private LocalDate dueDate;

    // userId is set automatically by the controller from JWT token, not required in request
    private Long userId;

    @NotNull(message = "Items are required")
    private List<DeliveryChallanItemRequestDTO> items;

}

