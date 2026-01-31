package com.example.gstapp.model.enums;

/**
 * Payment status enumeration for suppliers.
 * 
 * <p>PAY: Business needs to pay the supplier
 * RECEIVE: Business will receive payment from supplier</p>
 */
public enum PaymentStatus {
    PAY("pay", "Business needs to pay"),
    RECEIVE("receive", "Business will receive payment");

    private final String code;
    private final String description;

    PaymentStatus(String code, String description) {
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
     * Converts a string to PaymentStatus (case-insensitive).
     */
    public static PaymentStatus fromString(String status) {
        if (status == null) {
            return null;
        }
        for (PaymentStatus s : values()) {
            if (s.code.equalsIgnoreCase(status)) {
                return s;
            }
        }
        return null;
    }

    /**
     * Converts a string to PaymentStatus with default value.
     */
    public static PaymentStatus fromString(String status, PaymentStatus defaultValue) {
        PaymentStatus result = fromString(status);
        return result != null ? result : defaultValue;
    }
}

