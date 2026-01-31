package com.example.gstapp.dto.transaction;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryChallanResponseDTO {

    private Long id;
    private String refNo;
    private String refPrefix;
    private String customerName;
    private BigDecimal amount;
    private String stateOfSupply;
    private String description;

    @JsonDeserialize(using = Base64ByteArrayDeserializer.class)
    @JsonSerialize(using = Base64ByteArraySerializer.class)
    private byte[] image;

    private LocalDate date;
    private LocalDate dueDate;
    private Long userId;
    private List<DeliveryChallanItemResponseDTO> items;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

}

