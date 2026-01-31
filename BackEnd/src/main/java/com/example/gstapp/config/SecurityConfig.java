package com.example.gstapp.config;

import com.example.gstapp.service.authentication.CustomUserDetailsService;
import com.example.gstapp.util.JwtFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@RequiredArgsConstructor
@EnableMethodSecurity
public class SecurityConfig {

    @Value("${server.ssl.enabled:false}")
    private boolean sslEnabled;

    private static final String[] PUBLIC_URLS = {
            "/actuator/health",
            "/actuator/info",
            // Auth endpoints
            "/actuator/health",
            "/actuator/info",
            "/api/v1/auth/register",
            "/api/v1/auth/login",
            "/api/v1/auth/forgot-password",
            "/api/v1/auth/reset-password",
            "/api/v1/auth/validate-reset-token",
            "/api/v1/auth/send-otp",
            "/api/v1/auth/validate-otp",
            "/api/v1/auth/resend-otp",
            // Allow Admin Panel to fetch user details (for displaying user info in loan requests)
            "/api/v1/auth/user/id/**",

            // KYC test endpoints (for debugging only - remove in production)
            "/api/kyc/test/**",
            "/api/kyc/debug/**",
            "/api/kyc/final-test/**",

            // API documentation
            "/v3/api-docs/**",
            "/swagger-ui/**",
            "/swagger-ui.html",
            "/swagger-resources/**",
            "/webjars/**",

            // Payment urls
            "/payment/**",
            "/payu/**",
            "/actuator/**",
            "/eureka/**"
    };

    private final JwtFilter jwtFilter;
    private final CustomUserDetailsService userDetailsService;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(AbstractHttpConfigurer::disable)
                .csrf().disable()
                .httpBasic(org.springframework.security.config.Customizer.withDefaults()) // Enable HTTP Basic Auth for Admin Panel
                .authorizeHttpRequests(auth -> auth
                        // Public endpoints
                        .requestMatchers(PUBLIC_URLS).permitAll()

                        // User profile endpoints (temporary open, consider securing these)
                        // Supports both JWT Bearer tokens and HTTP Basic Auth
                        .requestMatchers(HttpMethod.GET, "/api/v1/auth/user/**").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/api/v1/auth/user/**").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/v1/sale-report/**").authenticated()

                        // Auth validation
                        .requestMatchers("/api/v1/auth/validate").authenticated()

                        // User management (Admin only)
                        .requestMatchers("/api/v1/users/**").hasRole("ADMIN")

                        // Reports (Admin and Merchant)
                        .requestMatchers("/api/v1/reports/**").hasAnyRole("ADMIN", "MERCHANT")

                        // Products (Admin and Merchant)
                        .requestMatchers(HttpMethod.GET, "/api/v1/products/**").authenticated()
                        .requestMatchers("/api/v1/products/**").hasAnyRole("ADMIN", "MERCHANT")

                        // Invoices (allow any authenticated user)
                        .requestMatchers("/api/v1/invoices/**").authenticated()

                        // Purchase Order
                        .requestMatchers(HttpMethod.GET, "/api/v1/purchase-orders/**").authenticated()
                        .requestMatchers("/api/v1/purchase-orders/**").hasAnyRole("ADMIN", "MERCHANT")

                        // Purchase Order Items
                        .requestMatchers(HttpMethod.GET, "/api/v1/purchase-order-items/**").authenticated()
                        .requestMatchers("/api/v1/purchase-order-items/**").hasAnyRole("ADMIN", "MERCHANT")

                        // Items (Admin and Merchant)
                        .requestMatchers(HttpMethod.GET, "/api/v1/items/**").authenticated()
                        // For development, you might want to allow all POST requests to /api/v1/items
                        // for authenticated users
                        .requestMatchers(HttpMethod.POST, "/api/v1/items/**").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/api/v1/items/**").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/items/**").authenticated()

                        .requestMatchers(HttpMethod.GET, "/api/v1/categories/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/v1/categories/**").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/api/v1/categories/**").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/categories/**").authenticated()

                        // Categories, Units, and Taxes (Authenticated)
                        .requestMatchers(HttpMethod.GET, "/api/v1/categories/**", "/api/v1/units/**",
                                "/api/v1/taxes/**")
                        .authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/v1/units/**").authenticated()
                        .requestMatchers("/api/v1/units/**").hasAnyRole("ADMIN", "MERCHANT")
                        .requestMatchers(HttpMethod.GET, "/api/v1/units/**").authenticated()
                        .requestMatchers("/api/v1/units/**").hasAnyRole("ADMIN", "MERCHANT")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/units/**").authenticated()
                        .requestMatchers("/api/v1/units/**").hasAnyRole("ADMIN", "MERCHANT")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/units/**").authenticated()
                        .requestMatchers("/api/v1/units/**").hasAnyRole("ADMIN", "MERCHANT")
                        // Expense (All authenticated users)
                        .requestMatchers("/api/v1/expenses/**").authenticated()

                        // Expense Categories (All authenticated users)
                        .requestMatchers("/api/v1/expense-categories/**").authenticated()

                        // Expense Items (All authenticated users)
                        .requestMatchers("/api/v1/expense-items/**").authenticated()

                        // Inventory Items - GET requests allowed for authenticated users
                        .requestMatchers(HttpMethod.GET, "/api/v1/inventory/**").authenticated()
                        // Allow authenticated users to toggle active status
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/inventory/status").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/v1/inventory/status").authenticated()
                        // Other inventory endpoints (POST, PUT, DELETE) require ADMIN or MERCHANT
                        .requestMatchers(HttpMethod.POST, "/api/v1/inventory/**").hasAnyRole("ADMIN", "MERCHANT")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/inventory/**").hasAnyRole("ADMIN", "MERCHANT")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/inventory/**").hasAnyRole("ADMIN", "MERCHANT")

                        // Expense Items (Admin and Merchant)
                        .requestMatchers(HttpMethod.GET, "/api/v1/stock/**").authenticated()
                        .requestMatchers("/api/v1/stock/**").hasAnyRole("ADMIN", "MERCHANT")

                        // Customers (Admin and Merchant) - GET allowed for authenticated, others
                        // require role
                        .requestMatchers(HttpMethod.GET, "/api/v1/customers/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/v1/customers/**").hasAnyRole("ADMIN", "MERCHANT")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/customers/**").hasAnyRole("ADMIN", "MERCHANT")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/customers/**").hasAnyRole("ADMIN", "MERCHANT")

                        // Suppliers (Admin and Merchant) - GET allowed for authenticated, others
                        // require role
                        .requestMatchers(HttpMethod.GET, "/api/v1/suppliers/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/v1/suppliers/**").hasAnyRole("ADMIN", "MERCHANT")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/suppliers/**").hasAnyRole("ADMIN", "MERCHANT")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/suppliers/**").hasAnyRole("ADMIN", "MERCHANT")

                        // Dashboard (All authenticated users)
                        .requestMatchers("/api/v1/dashboard/**").authenticated()

                        // Business Wallet (All authenticated users)
                        .requestMatchers("/api/v1/business-wallet/**").authenticated()

                        // Credit Requests (All authenticated users)
                        .requestMatchers("/api/v1/credit-requests/**").authenticated()

                        // All other requests require authentication
                        .anyRequest().authenticated())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS));

        // Add JWT filter
        http.addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}