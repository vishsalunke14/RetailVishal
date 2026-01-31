package com.example.wallet_service.util;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;
import java.util.function.Function;

@Component
public class JwtUtil {

    @Value("${jwt.secret}")
    private String secret;

    @jakarta.annotation.PostConstruct
    public void init() {
        if (secret == null || secret.trim().isEmpty()) {
            throw new IllegalStateException("JWT secret key must not be null or empty");
        }
        // Trim any whitespace that might cause issues
        secret = secret.trim();
        // Log secret info for debugging (not the actual secret value)
        System.out.println("=== Wallet Service JWT Configuration ===");
        System.out.println("JWT Secret loaded - Length: " + secret.length() + " characters");
        System.out.println("JWT Secret expected: Z7N4rFp4mX9yQ8LtW2G6OBfI1VjEKuHs (length: 32)");
        if (secret.length() != 32) {
            System.err.println("WARNING: JWT secret length mismatch! Expected 32, got " + secret.length());
        }
        if (!secret.equals("Z7N4rFp4mX9yQ8LtW2G6OBfI1VjEKuHs")) {
            System.err.println("WARNING: JWT secret does not match expected value!");
            System.err.println("This will cause token validation to fail.");
        } else {
            System.out.println("JWT Secret matches expected value ✓");
        }
        System.out.println("=========================================");
    }

    private Key getSignKey() {
        return Keys.hmacShaKeyFor(secret.getBytes());
    }

    public String extractUserId(String token) {
        final Claims claims = extractAllClaims(token);
        Object userIdClaim = claims.get("userId");
        
        if (userIdClaim == null) {
            throw new IllegalArgumentException("userId claim is missing from token");
        }
        
        // Handle different data types that userId might be stored as
        if (userIdClaim instanceof Long) {
            return String.valueOf((Long) userIdClaim);
        } else if (userIdClaim instanceof Integer) {
            return String.valueOf((Integer) userIdClaim);
        } else if (userIdClaim instanceof String) {
            String userIdStr = (String) userIdClaim;
            if (userIdStr.trim().isEmpty()) {
                throw new IllegalArgumentException("userId claim is empty");
            }
            return userIdStr;
        } else {
            // Fallback for other types
            String userIdStr = String.valueOf(userIdClaim);
            if ("null".equals(userIdStr) || userIdStr.trim().isEmpty()) {
                throw new IllegalArgumentException("userId claim is null or empty");
            }
            return userIdStr;
        }
    }

    public String extractRole(String token) {
        final Claims claims = extractAllClaims(token);
        return claims.get("role", String.class);
    }

    public Date extractExpiration(String token) {
        return extractClaim(token, Claims::getExpiration);
    }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        final Claims claims = extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getSignKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    private Boolean isTokenExpired(String token) {
        return extractExpiration(token).before(new Date());
    }

    public Boolean validateToken(String token) {
        if (token == null || token.trim().isEmpty()) {
            System.err.println("JWT Token validation failed: Token is null or empty");
            return false;
        }
        try {
            // Validate signature by parsing the token
            Jwts.parserBuilder().setSigningKey(getSignKey()).build().parseClaimsJws(token);
            // Also check if token is expired
            boolean expired = isTokenExpired(token);
            if (expired) {
                System.err.println("JWT Token validation failed: Token expired");
                return false;
            }
            System.out.println("JWT Token validation successful - signature and expiration valid");
            return true;
        } catch (io.jsonwebtoken.ExpiredJwtException e) {
            System.err.println("JWT Token validation failed: Token expired");
            System.err.println("Expired at: " + e.getClaims().getExpiration());
            return false;
        } catch (io.jsonwebtoken.security.SignatureException e) {
            System.err.println("========================================");
            System.err.println("JWT SIGNATURE VALIDATION FAILED!");
            System.err.println("This means the JWT secret is DIFFERENT between services");
            System.err.println("Error: " + e.getMessage());
            System.err.println("Current secret length: " + secret.length());
            System.err.println("Expected secret: Z7N4rFp4mX9yQ8LtW2G6OBfI1VjEKuHs");
            System.err.println("========================================");
            return false;
        } catch (io.jsonwebtoken.JwtException e) {
            System.err.println("JWT Token validation failed: " + e.getClass().getSimpleName());
            System.err.println("Error: " + e.getMessage());
            e.printStackTrace();
            return false;
        } catch (IllegalArgumentException e) {
            System.err.println("JWT Token validation failed: Invalid token format");
            System.err.println("Error: " + e.getMessage());
            return false;
        }
    }
}
