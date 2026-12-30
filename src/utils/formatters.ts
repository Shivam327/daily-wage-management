/**
 * Centralized formatting utilities for money and dates
 * Uses Indian locale (en-IN) for consistency
 */
export { formatMonthLabel } from "@/utils/date";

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

/**
 * Formats a date string as a readable date
 * @param dateString - ISO date string
 * @returns Formatted string like "02 Jan 2025" or empty string for invalid dates
 */
export function formatDate(dateString: string): string {
  if (!dateString) return "";
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}
