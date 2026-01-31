-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for wallet table
CREATE TRIGGER update_wallet_updated_at
    BEFORE UPDATE ON wallet
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Trigger for wallet_transaction table
CREATE TRIGGER update_wallet_transaction_updated_at
    BEFORE UPDATE ON wallet_transaction
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();