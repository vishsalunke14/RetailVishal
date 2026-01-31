package com.example.gstapp.util.constants;

public final class ExceptionMessageConstants {

    // Prevent instantiation
    private ExceptionMessageConstants() {}

    // --- Authentication & Identity ---
    public static final String USER_NOT_FOUND_USERNAME = "User not found with username: %s";
    public static final String USER_NOT_FOUND_EMAIL = "No user registered with email: %s";
    public static final String USER_NOT_FOUND_GENERIC = "User not found";
    public static final String INVALID_CREDENTIALS = "Invalid username or password";

    // --- Registration & Validation ---
    public static final String USERNAME_TAKEN = "Username is already taken";
    public static final String EMAIL_TAKEN = "Email is already in use";

    // --- Password Policy ---
    public static final String PASSWORD_TOO_SHORT = "Password must be at least 8 characters long";
    public static final String PASSWORD_MISSING_SPECIAL = "Password must contain at least one special character (!@#$%^&*())";
    public static final String PASSWORD_MISSING_DIGIT = "Password must contain at least one digit";
    public static final String PASSWORD_MISSING_UPPERCASE = "Password must contain at least one uppercase letter";

    // --- OTP & Security Tokens ---
    public static final String TOKEN_INVALID = "Invalid password reset token";
    public static final String TOKEN_EXPIRED = "Expired password reset token";

    // --- Null Checks ---
    public static final String NULL_REGISTER_REQUEST = "Register request cannot be null";
    public static final String INVALID_EMAIL_FORMAT = "Invalid email format";

    // --- CATEGORY EXCEPTIONS ---
    public static final String CATEGORY_NOT_FOUND = "Category not found with id: %s";
    public static final String CATEGORY_ALREADY_EXISTS = "Category with name '%s' already exists!";
    public static final String CATEGORY_HAS_PRODUCTS = "Cannot delete Category. It is referenced by existing Products.";

    // --- PARTY STATEMENT EXCEPTIONS ---
    public static final String PARTY_ID_NULL = "partyId cannot be null";
    public static final String USER_ID_NULL = "userId cannot be null";
    public static final String START_DATE_AFTER_END_DATE = "Start date cannot be after end date";
    public static final String PARTY_NOT_FOUND = "Party";

    // --- PURCHASE ORDER EXCEPTIONS ---
    public static final String SUPPLIER_ID_REQUIRED = "Supplier ID is required";
    public static final String SUPPLIER_NOT_FOUND_OR_UNAUTHORIZED = "Supplier not found or unauthorized";
    public static final String ORDER_MUST_HAVE_AT_LEAST_ONE_ITEM = "Order must have at least one item";
    public static final String ITEM_NOT_FOUND = "Item not found: ";
    public static final String QUANTITY_MUST_BE_POSITIVE = "Quantity must be positive";
    public static final String RATE_CANNOT_BE_NEGATIVE = "Rate cannot be negative";

}
