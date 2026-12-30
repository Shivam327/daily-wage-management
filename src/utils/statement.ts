import { addMonthsToMonthString, formatMonthLabel } from "./date";

export type StatementScope = "current" | "previous" | "allTime";
export type SortKey = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

export const getMonthRange = (
  month: string,
): { startDate: string; endDate: string } => {
  const [year, monthNumber] = month.split("-").map(Number);
  const endDay = new Date(year, monthNumber, 0).getDate();
  return {
    startDate: `${month}-01`,
    endDate: `${month}-${String(endDay).padStart(2, "0")}`,
  };
};

export const getStatementPeriod = (
  scope: StatementScope,
  selectedMonth: string,
): { targetMonth: string; period: string } => {
  const targetMonth =
    scope === "previous"
      ? addMonthsToMonthString(selectedMonth, -1)
      : selectedMonth;
  return {
    targetMonth,
    period: scope === "allTime" ? "All time" : formatMonthLabel(targetMonth),
  };
};

type Row = {
  date: string;
  amount: number;
  paymentMode?: string | null;
  paymentType?: string | null;
  category?: string | null;
};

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
