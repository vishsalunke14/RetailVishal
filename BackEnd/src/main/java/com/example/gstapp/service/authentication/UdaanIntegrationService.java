//package com.example.gstapp.service.authentication;
//
//import com.example.gstapp.dto.authentication.udaan.UdaanRegisterRequest;
//import com.example.gstapp.dto.authentication.udaan.UdaanRegisterResponse;
//import lombok.RequiredArgsConstructor;
//import lombok.extern.slf4j.Slf4j;
//import org.springframework.beans.factory.annotation.Value;
//import org.springframework.stereotype.Service;
//import org.springframework.web.reactive.function.client.WebClient;
//import org.springframework.web.reactive.function.client.WebClientResponseException;
//
///**
// * Service to integrate with Udaan project APIs
// * Handles user registration in Udaan system
// */
//@Slf4j
//@Service
//@RequiredArgsConstructor
//public class UdaanIntegrationService {
//
//    private final WebClient.Builder webClientBuilder;
//
//    @Value("${udaan.api.url}")
//    private String udaanApiUrl;
//
//    @Value("${udaan.api.key:}")
//    private String udaanApiKey;
//
//    /**
//     * Register user in Udaan system
//     * Endpoint: POST /api/v1/auth/register (Udaan's registration endpoint)
//     *
//     * @param request Udaan registration request with projectCode
//     * @return UdaanRegisterResponse containing user_id from Udaan
//     * @throws RuntimeException if registration fails
//     */
//    public UdaanRegisterResponse registerUserInUdaan(UdaanRegisterRequest request) {
//        try {
//            log.info("🚀 Registering user in Udaan system - Username: {}, ProjectCode: {}",
//                    request.getUsername(), request.getProjectCode());
//
//            WebClient webClient = webClientBuilder.baseUrl(udaanApiUrl).build();
//
//            UdaanRegisterResponse response = webClient.post()
//                    .uri("/api/v1/auth/register")
//                    .header("Content-Type", "application/json")
//                    .header("Accept", "application/json")
//                    // Add API key if required by Udaan
//                    .header("X-API-Key", udaanApiKey != null && !udaanApiKey.isEmpty() ? udaanApiKey : "")
//                    .bodyValue(request)
//                    .retrieve()
//                    .bodyToMono(UdaanRegisterResponse.class)
//                    .block();
//
//            if (response != null && "success".equals(response.getStatus())) {
//                log.info("✅ User registered successfully in Udaan - Udaan User ID: {}",
//                        response.getUserId());
//                return response;
//            } else {
//                String errorMsg = response != null ? response.getMessage() : "Unknown error";
//                log.error("❌ Udaan registration failed: {}", errorMsg);
//                throw new RuntimeException("Udaan registration failed: " + errorMsg);
//            }
//
//        } catch (WebClientResponseException e) {
//            log.error("❌ Udaan API error - Status: {}, Body: {}",
//                    e.getStatusCode(), e.getResponseBodyAsString());
//            throw new RuntimeException("Failed to register in Udaan: " + e.getResponseBodyAsString(), e);
//        } catch (Exception e) {
//            log.error("❌ Unexpected error during Udaan registration", e);
//            throw new RuntimeException("Failed to register in Udaan: " + e.getMessage(), e);
//        }
//    }
//
//    /**
//     * Build project code for Udaan registration
//     * Format: RETAIL_{retailUserId}
//     */
//    public String buildProjectCode(Long retailUserId) {
//        return "RETAIL_" + retailUserId;
//    }
//}