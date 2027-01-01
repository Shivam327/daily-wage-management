/**
 * Centralized formatting utilities for money and dates
 * Uses Indian locale (en-IN) for consistency
 */

/**
 * Formats a number as Indian Rupees currency
 * @param amount - The amount to format (can be null or undefined)
 * @returns Formatted string like "₹ 1,000" or "₹ 0" for invalid values
 */
export function formatMoney(amount: number | null | undefined): string {
  if (amount == null || isNaN(Number(amount))) return "₹ 0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/** "1 day" / "2 days" */
export function formatDays(n: number): string {
  return `${n} ${n === 1 ? "day" : "days"}`;
}

/** Bills only: like formatMoney but keeps paise when present, so printed lines add up exactly. */
export function formatBillMoney(amount: number | null | undefined): string {
  if (amount == null || isNaN(Number(amount))) return "₹ 0";
  const hasPaise = Math.round(Number(amount) * 100) % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export const round2 = (n: number): number => Math.round(n * 100) / 100;

/** Display only: '+91 98672 55145' for 10-digit Indian numbers, other numbers just trimmed. */
export function formatPhoneDisplay(phone: string | null | undefined): string {
  const raw = (phone ?? "").trim();
  const digits = raw.replace(/\D/g, "");
  const local =
    digits.length === 10
      ? digits
      : digits.length === 11 && digits.startsWith("0")
        ? digits.slice(1)
        : digits.length === 12 && digits.startsWith("91")
          ? digits.slice(2)
          : null;
  return local ? `+91 ${local.slice(0, 5)} ${local.slice(5)}` : raw;
}

/** ISO yyyy-MM-dd -> 'Wed, 30 Dec 2026'. Returns the input if unparsable. */
export function formatDateLong(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const day = d.toLocaleDateString("en-GB", { weekday: "short" });
  const mon = d.toLocaleDateString("en-GB", { month: "short" });
  return `${day}, ${d.getDate()} ${mon} ${d.getFullYear()}`;
}

/** File-name safe text: invalid characters become spaces, runs of spaces collapse, capped at 80 chars. */
export const safeFileName = (name: string): string =>
  name.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

export const statementFileName = (subject: string, period: string): string =>
  `${safeFileName(`Statement - ${subject} - ${period}`)}.pdf`;
