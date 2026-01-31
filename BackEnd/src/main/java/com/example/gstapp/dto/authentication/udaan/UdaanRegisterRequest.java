package com.example.gstapp.dto.authentication.udaan;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request body for Udaan User Registration
 * Maps to Udaan's MongoDB User schema
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UdaanRegisterRequest {

    @JsonProperty("username")
    private String username;

    @JsonProperty("email")
    private String email;

    @JsonProperty("password")
    private String password;

    // ✨ NEW: Project Code to link Retail user with Udaan user
    // Format: "RETAIL_{retailUserId}"
    @JsonProperty("project_code")
    private String projectCode;

}