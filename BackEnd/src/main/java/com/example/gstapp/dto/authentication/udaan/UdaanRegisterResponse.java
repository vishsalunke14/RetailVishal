package com.example.gstapp.dto.authentication.udaan;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Simplified Response from Udaan User Registration API
 * Flat structure - no nested classes
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UdaanRegisterResponse {

    @JsonProperty("status")
    private String status;

    @JsonProperty("message")
    private String message;

    @JsonProperty("user_id")
    private String userId;

    @JsonProperty("username")
    private String username;

    @JsonProperty("email")
    private String email;

}