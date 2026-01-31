-- Create wallet_transaction table
CREATE TABLE wallet_transaction (
                                    id BIGSERIAL PRIMARY KEY,
                                    txn_id VARCHAR(100) NOT NULL,
                                    order_id VARCHAR(100) NOT NULL,
                                    user_id BIGINT NOT NULL,
                                    type VARCHAR(20) NOT NULL,
                                    amount NUMERIC(19, 2) NOT NULL,
                                    opening_balance NUMERIC(19, 2) NOT NULL DEFAULT 0.00,
                                    closing_balance NUMERIC(19, 2) NOT NULL DEFAULT 0.00,
                                    status VARCHAR(20) NOT NULL,
                                    source VARCHAR(50) NOT NULL,
                                    remarks VARCHAR(500),
                                    gateway VARCHAR(50),

    -- PayU specific fields
                                    mihpayid VARCHAR(100),
                                    payment_mode VARCHAR(20),
                                    bank_ref_num VARCHAR(100),
                                    card_hash VARCHAR(100),
                                    gateway_response TEXT,

    -- Timestamps
                                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                    completed_at TIMESTAMP,

                                    CONSTRAINT uq_txn_id UNIQUE (txn_id),
                                    CONSTRAINT chk_amount_positive CHECK (amount > 0),
                                    CONSTRAINT chk_type CHECK (type IN ('CREDIT', 'DEBIT', 'REFUND')),
                                    CONSTRAINT chk_status CHECK (status IN ('INITIATED', 'SUCCESS', 'FAILED', 'HASH_MISMATCH', 'PENDING'))
);

-- Create indexes
CREATE INDEX idx_wallet_txn_user_created ON wallet_transaction(user_id, created_at DESC);
CREATE INDEX idx_wallet_txn_status ON wallet_transaction(status);
CREATE INDEX idx_wallet_txn_txnid ON wallet_transaction(txn_id);
CREATE INDEX idx_wallet_txn_order_id ON wallet_transaction(order_id);
CREATE INDEX idx_wallet_txn_mihpayid ON wallet_transaction(mihpayid);

-- Add comments
COMMENT ON TABLE wallet_transaction IS 'Transaction history for all wallet operations';
COMMENT ON COLUMN wallet_transaction.txn_id IS 'PayU transaction ID';
COMMENT ON COLUMN wallet_transaction.order_id IS 'Internal order reference';
COMMENT ON COLUMN wallet_transaction.type IS 'CREDIT/DEBIT/REFUND';
COMMENT ON COLUMN wallet_transaction.status IS 'INITIATED/SUCCESS/FAILED';
COMMENT ON COLUMN wallet_transaction.gateway_response IS 'Complete PayU response JSON';