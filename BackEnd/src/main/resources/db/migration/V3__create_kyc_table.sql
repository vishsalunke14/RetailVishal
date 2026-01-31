CREATE TABLE kyc (
    id BIGSERIAL PRIMARY KEY,

    /* ================== USER ================== */
    user_id BIGINT NOT NULL,

    /* ================== AADHAAR ================== */
    aadhaar_number VARCHAR(12),
    aadhaar_verified BOOLEAN,
    aadhaar_otp_sent BOOLEAN,
    aadhaar_otp_expires_at TIMESTAMP,
    aadhaar_request_id VARCHAR(255),
    aadhaar_full_name VARCHAR(255),
    aadhaar_dob DATE,
    aadhaar_gender VARCHAR(1),
    aadhaar_zip VARCHAR(6),
    aadhaar_care_of VARCHAR(255),
    aadhaar_share_code VARCHAR(4),

    aadhaar_address TEXT,
    aadhaar_profile_image_b64 TEXT,
    aadhaar_zip_data_url TEXT,
    aadhaar_raw_xml_url TEXT,
    aadhaar_verification_response TEXT,

    /* ================== PAN ================== */
    pan_verified BOOLEAN,
    pan_full_name VARCHAR(255),
    pan_client_id VARCHAR(255),
    pan_name_similarity DOUBLE PRECISION,
    pan_verification_response TEXT,

    /* ================== BANK ================== */
    bank_account_number VARCHAR(255),
    ifsc_code VARCHAR(255),
    bank_verified BOOLEAN,
    bank_account_exists BOOLEAN,
    bank_full_name VARCHAR(255),
    bank_amount_deposited DOUBLE PRECISION,
    bank_client_id VARCHAR(255),
    bank_verification_response TEXT,

    /* ================== FINAL KYC ================== */
    verified BOOLEAN,
    verification_status VARCHAR(255),
    verification_response TEXT,
    rejection_reason VARCHAR(255),
    quickekyc_reference_id VARCHAR(255),

    submitted_at TIMESTAMP,
    verified_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,

    /* ================== CONSTRAINTS ================== */
    CONSTRAINT uk_kyc_user UNIQUE (user_id),
    CONSTRAINT uk_kyc_aadhaar UNIQUE (aadhaar_number),

    CONSTRAINT fk_kyc_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);
