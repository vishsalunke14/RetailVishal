package com.example.gstapp.config;

import com.example.gstapp.dto.wallet.CommissionDeductionRequest;
import com.example.gstapp.dto.wallet.CommissionDeductionResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
        name = "wallet-deduction-service",
        url = "${wallet-service.url:http://localhost:8082}",
        configuration = FeignConfig.class
)
public interface WalletDeductionClient {

    @PostMapping(value = "/wallet/deduct/invoice-commission",
            consumes = "application/json",
            produces = "application/json")
    CommissionDeductionResponse deductInvoiceCommission(@RequestBody CommissionDeductionRequest request);
}