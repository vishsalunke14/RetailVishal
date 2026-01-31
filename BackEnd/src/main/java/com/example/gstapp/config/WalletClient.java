package com.example.gstapp.config;

import com.example.gstapp.dto.wallet.PaymentInitRequest;
import com.example.gstapp.dto.wallet.PaymentInitResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
        name = "wallet-service",
        url = "${wallet-service.url:http://localhost:8082}",
        configuration = FeignConfig.class
)
public interface WalletClient {

    @PostMapping(value = "/payments/initiate", consumes = "application/json", produces = "application/json")
    PaymentInitResponse initiatePayment(@RequestBody PaymentInitRequest request);
}