import { addMonthsToMonthString, formatDisplayDate, formatMonthLabel } from "./date";

export type StatementScope = "current" | "previous" | "allTime" | "custom";
// from/to (yyyy-MM-dd, inclusive) are only used by "custom".
export type StatementPeriod = { scope: StatementScope; from?: string; to?: string };
export type SortKey = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

export const getMonthRange = (
  month: string,
): { startDate: string; endDate: string } => {
  const [year, monthNumber] = month.split("-").map(Number);
  // Plain arithmetic: the Date(year, month, 0) overflow trick gave the 30th for December on-device.
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const endDay = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][monthNumber - 1];
  return {
    startDate: `${month}-01`,
    endDate: `${month}-${String(endDay).padStart(2, "0")}`,
  };
};

export const getStatementPeriod = (
  { scope, from = "", to = "" }: StatementPeriod,
  selectedMonth: string,
): { targetMonth: string; period: string } => {
  const targetMonth =
    scope === "previous"
      ? addMonthsToMonthString(selectedMonth, -1)
      : selectedMonth;
  const period =
    scope === "allTime"
      ? "All time"
      : scope === "custom"
        ? `${formatDisplayDate(from)} - ${formatDisplayDate(to)}`
        : formatMonthLabel(targetMonth);
  return { targetMonth, period };
};

type Row = {
  date: string;
  amount: number;
  paymentMode?: string | null;
  paymentType?: string | null;
  category?: string | null;
};

/** Custom period: the caller loaded all-time rows; keep only from..to. Other scopes pass through. */
export const applyCustomRange = <T extends { date: string }>(rows: T[], p: StatementPeriod): T[] =>
  p.scope === "custom" ? rows.filter((r) => r.date >= (p.from ?? "") && r.date <= (p.to ?? "")) : rows;

/** Date-range + multi-select filters (empty list = no filter), then sort. */
export const filterSortRows = <T extends Row>(
  rows: T[],
  o: {
    dateFrom: string;
    dateTo: string;
    sortKey: SortKey;
    modes?: string[];
    types?: string[];
    categories?: string[];
  },
): T[] => {
  const pass = (list: string[] | undefined, value: string | null | undefined) =>
    !list?.length || list.includes(value ?? "");
  return rows
    .filter(
      (r) =>
        r.date >= o.dateFrom &&
        r.date <= o.dateTo &&
        pass(o.modes, r.paymentMode) &&
        pass(o.types, r.paymentType) &&
        pass(o.categories, r.category),
    )
    .sort((a, b) => {
      if (o.sortKey === "date-asc") return a.date.localeCompare(b.date);
      if (o.sortKey === "amount-desc") return b.amount - a.amount;
      if (o.sortKey === "amount-asc") return a.amount - b.amount;
      return b.date.localeCompare(a.date);
    });
};
