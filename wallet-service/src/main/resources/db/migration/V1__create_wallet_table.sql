-- Create wallet table
CREATE TABLE wallet (
                        id BIGSERIAL PRIMARY KEY,
                        user_id BIGINT NOT NULL,
                        balance NUMERIC(19, 2) NOT NULL DEFAULT 0.00,
                        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

                        CONSTRAINT uq_wallet_user_id UNIQUE (user_id),
                        CONSTRAINT chk_balance_positive CHECK (balance >= 0)
);

-- Create index for faster lookups
CREATE INDEX idx_wallet_user_id ON wallet(user_id);

-- Add comments
COMMENT ON TABLE wallet IS 'Stores user wallet balances for wallet-service';
COMMENT ON COLUMN wallet.user_id IS 'Reference to user ID from retail-billing-service (no FK across microservices)';
COMMENT ON COLUMN wallet.balance IS 'Current available balance';