package com.example.wallet_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class PaymentInitRequest {
    @JsonProperty("userId")
    private Long userId;

    @JsonProperty("amount")
    private BigDecimal amount;

    @JsonProperty("email")
    private String email;

    @JsonProperty("firstname")
    private String firstname;
}