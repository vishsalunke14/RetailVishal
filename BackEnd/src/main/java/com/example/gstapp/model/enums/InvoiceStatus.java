package com.example.gstapp.model.enums;

/**
 * Invoice payment status enumeration.
 * 
 * <p>CASH: Invoice is paid immediately
 * CREDIT: Invoice is paid later (on credit)</p>
 */
public enum InvoiceStatus {
    CASH("CASH", "Paid immediately"),
    CREDIT("CREDIT", "Paid later on credit");

    private final String code;
    private final String description;

    InvoiceStatus(String code, String description) {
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
     * Converts a string to InvoiceStatus (case-insensitive).
     * 
     * @param status Status string
     * @return InvoiceStatus or null if not found
     */
    public static InvoiceStatus fromString(String status) {
        if (status == null) {
            return null;
        }
        for (InvoiceStatus s : values()) {
            if (s.code.equalsIgnoreCase(status)) {
                return s;
            }
        }
        return null;
    }

    /**
     * Converts a string to InvoiceStatus with default value.
     * 
     * @param status Status string
     * @param defaultValue Default value if not found
     * @return InvoiceStatus
     */
    public static InvoiceStatus fromString(String status, InvoiceStatus defaultValue) {
        InvoiceStatus result = fromString(status);
        return result != null ? result : defaultValue;
    }
}

