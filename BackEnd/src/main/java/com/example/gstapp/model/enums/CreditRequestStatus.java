package com.example.gstapp.model.enums;

/**
 * Credit request status enumeration.
 */
public enum CreditRequestStatus {
    PENDING("PENDING", "Request is pending approval"),
    ACCEPTED("ACCEPTED", "Request has been accepted"),
    REJECTED("REJECTED", "Request has been rejected");

    private final String code;
    private final String description;

    CreditRequestStatus(String code, String description) {
        this.code = code;
        this.description = description;
    }

    public String getCode() {
        return code;
    }

    public String getDescription() {
        return description;
    }

    /**
     * Converts a string to CreditRequestStatus (case-insensitive).
     */
    public static CreditRequestStatus fromString(String status) {
        if (status == null) {
            return null;
        }
        for (CreditRequestStatus s : values()) {
            if (s.code.equalsIgnoreCase(status)) {
                return s;
            }
        }
        return null;
    }

    /**
     * Converts a string to CreditRequestStatus with default value.
     */
    public static CreditRequestStatus fromString(String status, CreditRequestStatus defaultValue) {
        CreditRequestStatus result = fromString(status);
        return result != null ? result : defaultValue;
    }
}

