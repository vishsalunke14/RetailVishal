import { useTransactionDate } from './useTransactionDate';

/**
 * Thin alias around useTransactionDate to match existing API expectations.
 * Provides date string, picker state, and formatters.
 */
export const useDatePicker = (initialDate?: Date | string) =>
  useTransactionDate({ initialDate });


