/**
 * The mockups show prices with thousands separators ("2,500 DZD"), while the
 * app previously printed raw integers. Amounts are stored as whole DZD.
 */
export function formatDzd(amount: number, options: { suffix?: string } = {}): string {
  const { suffix = "DZD" } = options;
  if (!Number.isFinite(amount)) return `0 ${suffix}`;
  return `${Math.round(amount).toLocaleString("en-US")} ${suffix}`;
}

/** Numeric part only, for layouts that style the currency separately. */
export function formatAmount(amount: number): string {
  if (!Number.isFinite(amount)) return "0";
  return Math.round(amount).toLocaleString("en-US");
}

/** Trims trailing zeros so 2.0 m reads as "2 m" but 2.5 m keeps its decimal. */
export function formatMeters(meters: number): string {
  if (!Number.isFinite(meters)) return "0";
  return Number.isInteger(meters) ? String(meters) : meters.toFixed(1);
}
