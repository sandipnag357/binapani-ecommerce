export const FREE_EXPRESS_THRESHOLD_CENTS = 1000000; // ₹10,000
export const FREE_STANDARD_THRESHOLD_CENTS = 500000; // ₹5,000
export const EXPRESS_SHIPPING_CENTS = 49900; // ₹499
export const STANDARD_SHIPPING_CENTS = 19900; // ₹199

export function formatPrice(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export function formatExactPrice(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export const PROMO_CODES: Record<string, { discountPercent: number; label: string }> = {
  BINAPANI10: { discountPercent: 10, label: "10% Welcome Atelier Privilege" },
  ATELIER20: { discountPercent: 20, label: "20% Private Client Privilege" },
};
