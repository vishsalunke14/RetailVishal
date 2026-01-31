/**
 * Format number as user types - Indian numbering system (lakhs/crores)
 * Formats numbers with commas as the user types
 * @param value - The input string value
 * @param allowDecimals - Whether to allow decimal points (default: false)
 * @returns Formatted string with Indian numbering system commas
 */
export const formatNumberAsYouType = (value: string, allowDecimals: boolean = false): string => {
  if (!value) return '';
  
  // Remove all non-numeric characters except decimal point if allowed
  // This handles both raw input and already-formatted input (with commas)
  const regex = allowDecimals ? /[^0-9.]/g : /[^0-9]/g;
  let numericValue = value.replace(regex, '');
  
  // Handle multiple decimal points - keep only the first one
  if (allowDecimals) {
    const parts = numericValue.split('.');
    if (parts.length > 2) {
      numericValue = parts[0] + '.' + parts.slice(1).join('');
    }
    // Limit to 2 decimal places
    if (parts.length === 2 && parts[1].length > 2) {
      numericValue = parts[0] + '.' + parts[1].substring(0, 2);
    }
  }
  
  if (!numericValue) return '';
  
  // Parse the number - handle both integer and decimal
  let num: number;
  if (allowDecimals) {
    num = parseFloat(numericValue);
  } else {
    // For integers, parse as int but handle empty string
    num = numericValue === '' ? 0 : parseInt(numericValue, 10);
  }
  
  if (isNaN(num) || num < 0) return '';
  
  // Format with Indian numbering system (en-IN locale)
  if (allowDecimals) {
    return num.toLocaleString('en-IN', { 
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
      useGrouping: true
    });
  } else {
    return num.toLocaleString('en-IN', { 
      maximumFractionDigits: 0,
      useGrouping: true
    });
  }
};

/**
 * Parse formatted number string back to number
 * Removes commas and converts to number
 * @param formattedValue - The formatted string (e.g., "1,00,000")
 * @returns The numeric value
 */
export const parseFormattedNumber = (formattedValue: string): number => {
  if (!formattedValue) return 0;
  const numericString = formattedValue.replace(/,/g, '');
  const num = parseFloat(numericString);
  return isNaN(num) ? 0 : num;
};

/**
 * Format amount for display (with ₹ symbol and Indian numbering)
 * @param amount - The numeric amount
 * @param showDecimals - Whether to show decimal places (default: true)
 * @returns Formatted string like "₹1,00,000.00"
 */
export const formatAmountDisplay = (amount: number, showDecimals: boolean = true): string => {
  if (amount === 0) return '₹0' + (showDecimals ? '.00' : '');
  
  const options: Intl.NumberFormatOptions = {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  };
  
  return amount.toLocaleString('en-IN', options);
};

/**
 * Format number for display (without currency symbol)
 * @param num - The numeric value
 * @param showDecimals - Whether to show decimal places (default: false)
 * @returns Formatted string like "1,00,000" or "1,00,000.50"
 */
export const formatNumberDisplay = (num: number, showDecimals: boolean = false): string => {
  if (num === 0) return '0' + (showDecimals ? '.00' : '');
  
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
};
