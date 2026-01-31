export const parseCurrency = (value: string): number => {
  const num = parseFloat(value);
  return isNaN(num) ? 0 : num;
};

export const formatCurrency = (value: number): string => value.toFixed(2);

// Kept for backward compatibility (legacy "GST 18%" strings).
export const toTaxPercent = (t: string): number => {
  if (!t) return 0;
  const normalized = String(t).toLowerCase();
  if (normalized.includes('without')) return 0;
  const match = normalized.match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
};

export const formatDate = (d: Date): string => {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

export const toLocalDateString = (d: Date): string => d.toISOString().slice(0, 10);

export const formatAmount = (value: string): string => {
  return value
    .replace(/[^0-9.]/g, "")
    .replace(/(\..*)\./g, "$1")
    .replace(/^(\d+\.\d{0,2}).*$/, "$1");
};

