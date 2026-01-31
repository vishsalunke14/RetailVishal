CREATE TABLE credit_loans (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    amount DECIMAL(19, 2) NOT NULL,
    tenure_months INTEGER NOT NULL,
    status VARCHAR(50) NOT NULL,
    rejection_reason VARCHAR(255),
    admin_message VARCHAR(255),
    requested_at TIMESTAMP,
    approved_at TIMESTAMP,
    approved_amount NUMERIC(19, 2),
    updated_at TIMESTAMP
);

CREATE TABLE loan_installments (
    id BIGSERIAL PRIMARY KEY,
    loan_id BIGINT NOT NULL,
    installment_number INTEGER NOT NULL,
    amount DECIMAL(19, 2) NOT NULL,
    due_date DATE NOT NULL,
    paid_date DATE,
    status VARCHAR(50) NOT NULL,
    CONSTRAINT fk_loan FOREIGN KEY (loan_id) REFERENCES credit_loans(id)
);
