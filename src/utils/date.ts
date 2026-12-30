import { format, parseISO, addMonths } from "date-fns";

export const getCurrentMonth = (): string => {
  const now = new Date();
  return format(now, "yyyy-MM");
};

export const formatMonthLabel = (month: string): string => {
  const parsed = parseISO(`${month}-01`);
  return format(parsed, "MMMM yyyy");
};

export const getMonthFromDate = (dateString: string): string => {
  const parsed = parseISO(dateString);
  return format(parsed, "yyyy-MM");
};

export const addMonthsToMonthString = (
  month: string,
  months: number
): string => {
  const parsed = parseISO(`${month}-01`);
  const next = addMonths(parsed, months);
  return format(next, "yyyy-MM");
};

export const formatDisplayDate = (date: string | null | undefined): string => {
  if (!date) return "";
  try {
    return format(parseISO(date), "MMM dd, yyyy");
  } catch {
    return date;
  }
};

export const formatShortDate = (date: string | null | undefined): string => {
  if (!date) return "";
  try {
    return format(parseISO(date), "dd MMM");
  } catch {
    return date;
  }
};


