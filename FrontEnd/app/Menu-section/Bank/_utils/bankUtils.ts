/**
 * Format amount with Indian locale formatting
 */
export const formatAmount = (amount: number): string => {
  return amount.toLocaleString("en-IN", { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  });
};

/**
 * Format date as DD/MM/YYYY
 */
export const formatDate = (date: Date): string => {
  const day = date.getDate().toString().padStart(2, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

/**
 * Format number with commas for opening balance input
 */
export const formatNumberWithCommas = (value: string): string => {
  const numericValue = value.replace(/[^0-9.]/g, "");
  if (!numericValue) return "";
  
  const num = parseFloat(numericValue);
  if (isNaN(num)) return "";
  
  if (num >= 1000) {
    return num.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }
  return numericValue;
};

