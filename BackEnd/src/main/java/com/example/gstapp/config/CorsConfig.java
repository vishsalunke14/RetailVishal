package com.example.gstapp.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.Arrays;
import java.util.List;

@Configuration
public class CorsConfig {
    private static final List<String> ALLOWED_ORIGINS = Arrays.asList(
        "https://retailbilling.ltd",       // main frontend domain
        "https://www.retailbilling.ltd",   // optional www version
        "https://api.retailbilling.ltd",   // backend domain (for internal calls)
        "https://ai.retailbilling.ltd",    // AI service domain
        "http://localhost:5173",           // Admin Panel (Vite dev server)
        "http://localhost:8081",            // metro/expo (development)
        "http://localhost:19006",          // expo web (development)
        "http://localhost:3000",           // React dev server (development)
        "http://127.0.0.1:3000",           // React dev server alternative (development)
        "http://localhost:19000",          // Expo dev server (development)
        "http://127.0.0.1:8081",           // Localhost alternative (development)
        "http://127.0.0.1:19006",           // Localhost alternative (development)
        "http://127.0.0.1:5173"            // Admin Panel localhost alternative (development)
    );

    // List of allowed headers
    private static final List<String> ALLOWED_HEADERS = Arrays.asList(
        "Origin", 
        "Content-Type", 
        "Accept", 
        "Authorization",
        "X-Requested-With",
        "Access-Control-Allow-Origin",
        "Access-Control-Allow-Credentials"
    );

    // List of allowed methods
    private static final List<String> ALLOWED_METHODS = Arrays.asList(
        "GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"
    );

    @Bean
    public CorsFilter corsFilter() {
        CorsConfiguration cors = new CorsConfiguration();
        
        // Set allowed origins
        cors.setAllowedOrigins(ALLOWED_ORIGINS);
        
        // Configure allowed headers, methods, and credentials
        cors.setAllowedHeaders(ALLOWED_HEADERS);
        cors.setAllowedMethods(ALLOWED_METHODS);
        cors.setAllowCredentials(true);
        
        // Set max age of the CORS preflight request
        cors.setMaxAge(3600L);
        
        // Configure exposed headers if needed
        cors.setExposedHeaders(List.of("Authorization"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        // Apply CORS configuration to all endpoints
        source.registerCorsConfiguration("/**", cors);

        return new CorsFilter(source);
    }
}


