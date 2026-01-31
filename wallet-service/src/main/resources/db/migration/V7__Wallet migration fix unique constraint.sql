-- Remove unique constraint on user_id
ALTER TABLE wallet DROP CONSTRAINT IF EXISTS uq_wallet_user_id;

-- Remove unique index if exists
DROP INDEX IF EXISTS idx_wallet_user_id;

-- Create non-unique performance indexes
CREATE INDEX IF NOT EXISTS idx_wallet_user_id ON wallet(user_id);
CREATE INDEX IF NOT EXISTS idx_wallet_created_at ON wallet(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_user_created ON wallet(user_id, created_at DESC);
