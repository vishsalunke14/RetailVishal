package com.example.wallet_service.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

        @Autowired
        private JwtRequestFilter jwtRequestFilter;

        @org.springframework.beans.factory.annotation.Value("${spring.security.user.name}")
        private String adminUsername;

        @org.springframework.beans.factory.annotation.Value("${spring.security.user.password}")
        private String adminPassword;

        @Bean
        public org.springframework.security.core.userdetails.UserDetailsService userDetailsService() {
                org.springframework.security.core.userdetails.UserDetails admin = org.springframework.security.core.userdetails.User
                                .withUsername(adminUsername)
                                .password(passwordEncoder().encode(adminPassword))
                                .roles("ADMIN")
                                .build();
                return new org.springframework.security.provisioning.InMemoryUserDetailsManager(admin);
        }

        @Bean
        public org.springframework.security.crypto.password.PasswordEncoder passwordEncoder() {
                return new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder();
        }

        @Bean
        public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                http
                                .csrf(csrf -> csrf.disable())
                                .cors(cors -> cors.configurationSource(corsConfigurationSource())) // Enable CORS
                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                                .authorizeHttpRequests(auth -> auth
                                                .requestMatchers("/payments/**").permitAll()
                                                .requestMatchers("/payu/**").permitAll()
                                                .requestMatchers("/actuator/**").permitAll()
                                                .requestMatchers("/emi/**").permitAll()
                                                .requestMatchers("/credit-loan/admin/**").hasRole("ADMIN")
                                                .anyRequest().authenticated())
                                .httpBasic(org.springframework.security.config.Customizer.withDefaults())
                                .addFilterBefore(jwtRequestFilter,
                                                org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class);

                return http.build();
        }

        @Bean
        public org.springframework.web.cors.CorsConfigurationSource corsConfigurationSource() {
                org.springframework.web.cors.CorsConfiguration configuration = new org.springframework.web.cors.CorsConfiguration();
                configuration.setAllowedOriginPatterns(java.util.Arrays.asList("*")); // Allow ALL for dev
                configuration.setAllowedMethods(java.util.Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
                configuration.setAllowedHeaders(java.util.Arrays.asList("*"));
                configuration.setAllowCredentials(true);
                org.springframework.web.cors.UrlBasedCorsConfigurationSource source = new org.springframework.web.cors.UrlBasedCorsConfigurationSource();
                source.registerCorsConfiguration("/**", configuration);
                return source;
        }
}