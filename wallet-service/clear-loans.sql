-- Script to clear all loan data for testing
-- Run this in PostgreSQL to flush loan tables

-- Delete loan installments first (due to foreign key constraint)
DELETE FROM loan_installments;

-- Delete all credit loans
DELETE FROM credit_loans;

-- Reset sequences (optional, but good for clean testing)
ALTER SEQUENCE credit_loans_id_seq RESTART WITH 1;
ALTER SEQUENCE loan_installments_id_seq RESTART WITH 1;

-- Verify tables are empty
SELECT COUNT(*) as credit_loans_count FROM credit_loans;
SELECT COUNT(*) as loan_installments_count FROM loan_installments;
