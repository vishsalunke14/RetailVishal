package com.example.gstapp.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Slf4j
@Configuration
public class WebClientConfig {

    @Value("${quickkyc.api.url}")
    private String apiUrl;

    @Bean
    public WebClient webClient() {
        log.info("Initializing WebClient for QuickKYC");
        log.info("Base URL: {}", apiUrl);

        return WebClient.builder()
                .baseUrl(apiUrl)
                .defaultHeader("Content-Type", "application/json")
                .defaultHeader("Accept", "application/json")
                // NOTE: QuickKYC uses API key in request body, NOT in headers
                .build();
    }
}