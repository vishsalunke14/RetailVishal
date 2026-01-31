-- Migration script to add missing fields to wallet table
-- Execute this on your PostgreSQL database

-- Add commission column (nullable, as per entity definition)
ALTER TABLE wallet
    ADD COLUMN IF NOT EXISTS commission NUMERIC(19, 4);

-- Add invoice_id column (nullable)
ALTER TABLE wallet
    ADD COLUMN IF NOT EXISTS invoice_id BIGINT;

-- Add loan_id column (nullable)
ALTER TABLE wallet
    ADD COLUMN IF NOT EXISTS loan_id BIGINT;

-- Add installment_number column (nullable)
ALTER TABLE wallet
    ADD COLUMN IF NOT EXISTS installment_number INTEGER;

-- Add comments to document the columns
COMMENT ON COLUMN wallet.commission IS 'Commission earned (0.05% of invoice total). Populated when invoice is generated. NULL for loan EMI transactions';
COMMENT ON COLUMN wallet.invoice_id IS 'Invoice ID from Retail Service. Populated when user generates invoice. NULL for loan EMI transactions';
COMMENT ON COLUMN wallet.loan_id IS 'Loan ID from Credit Loan table. Populated when EMI is debited. NULL for invoice transactions';
COMMENT ON COLUMN wallet.installment_number IS 'Installment number for EMI payment. Populated when EMI is debited. NULL for invoice transactions';

-- Verify the changes
SELECT
    column_name,
    data_type,
    numeric_precision,
    numeric_scale,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'wallet'
ORDER BY ordinal_position;