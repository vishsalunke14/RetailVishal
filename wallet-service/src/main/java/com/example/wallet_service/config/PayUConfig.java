package com.example.wallet_service.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "payu")
@Data
public class PayUConfig {
    private String key;
    private String salt;
    private String paymentUrl;
    private String successUrl;
    private String failureUrl;
}

