package com.example.gstapp.dto.wallet;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class PaymentInitResponse {
    @JsonProperty("paymentUrl")
    private String paymentUrl;

    @JsonProperty("key")
    private String key;

    @JsonProperty("txnId")
    private String txnId;

    @JsonProperty("amount")
    private BigDecimal amount;

    @JsonProperty("productInfo")
    private String productInfo;

    @JsonProperty("firstname")
    private String firstname;

    @JsonProperty("email")
    private String email;

    @JsonProperty("udf1")
    private String udf1;

    @JsonProperty("hash")
    private String hash;

    @JsonProperty("surl")
    private String surl;

    @JsonProperty("furl")
    private String furl;
}