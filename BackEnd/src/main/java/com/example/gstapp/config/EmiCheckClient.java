package com.example.gstapp.config;

import com.example.gstapp.config.FeignConfig;
import com.example.gstapp.dto.wallet.PendingEmiCheckResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(
        name = "wallet-emi-check-service",
        url = "${wallet-service.url:http://localhost:8082}",
        configuration = FeignConfig.class
)
public interface EmiCheckClient {

    @GetMapping("/emi/check/{userId}")
    PendingEmiCheckResponse checkPendingEmi(@PathVariable("userId") Long userId);
}