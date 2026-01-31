package com.example.wallet_service.config;

import com.example.wallet_service.util.JwtUtil;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayList;

@lombok.extern.slf4j.Slf4j
@Component
@RequiredArgsConstructor
public class JwtRequestFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        final String authorizationHeader = request.getHeader("Authorization");

        String userId = null;
        String jwt = null;

        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            jwt = authorizationHeader.substring(7);
            log.info("Received JWT token, length: {}", jwt.length());
            
            // Validate token signature FIRST before extracting claims
            if (!jwtUtil.validateToken(jwt)) {
                log.error("JWT token validation failed - invalid signature or expired");
                log.error("This usually indicates a JWT secret mismatch between services");
                log.error("Check that both services use the same jwt.secret value");
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.setContentType("application/json");
                response.getWriter().write("{\"error\":\"JWT token validation failed - invalid signature or expired\"}");
                return;
            }
            
            // Only extract userId if token is valid
            try {
                userId = jwtUtil.extractUserId(jwt);
                log.info("Extracted userId from JWT: {}", userId);
            } catch (Exception e) {
                log.error("Failed to extract userId from valid token: {}", e.getMessage());
                log.error("Full exception: ", e);
                chain.doFilter(request, response);
                return;
            }
        } else {
            log.warn("No Bearer token found in Authorization header. Header value: {}",
                    authorizationHeader != null ? "present but invalid format" : "null");
        }

        // Set authentication if we have userId
        if (userId != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            String role = jwtUtil.extractRole(jwt);
            java.util.List<org.springframework.security.core.authority.SimpleGrantedAuthority> authorities = new java.util.ArrayList<>();
            if (role != null) {
                authorities.add(
                        new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_" + role));
            }

            UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                    userId, null, authorities);
            authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(authToken);
            log.info("Authentication set for userId: {}", userId);
        }
        chain.doFilter(request, response);
    }
}
