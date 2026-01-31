/**
 * Hook for sanitizing numeric inputs (integers and decimals)
 */
export const useAmountSanitizer = () => {
  const sanitizeInteger = (text: string): string => {
    return text.replace(/[^0-9]/g, '');
  };

  const sanitizeDecimal = (text: string): string => {
    let cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) {
      cleaned = parts[0] + '.' + parts.slice(1).join('');
    }
    return cleaned;
  };

  return {
    sanitizeInteger,
    sanitizeDecimal,
  };
};

