import type { SiteExpense, SiteIncome } from "@/models";
import { format, parseISO } from "date-fns";
import { Linking } from "react-native";
import { formatBillMoney, formatMoney } from "@/utils/formatters";

type WorkerPaymentStatementRow = {
  date: string;
  amount: number;
  paymentMode?: string | null;
  paymentType?: string | null;
  workerName?: string;
  siteName?: string | null;
  description?: string | null;
};

type WorkerStatementSummary = {
  presentDays: number;
  dailyWage: number;
  totalEarned: number;
  totalPaid: number;
  balance: number;
};

type WhatsAppOpenParams = {
  phone: string;
  defaultCountryCode?: string;
};

const STATEMENT_SEPARATOR = "————————————————";

const formatStatementDate = (dateString: string): string => {
  try {
    return format(parseISO(dateString), "dd MMM");
  } catch {
    return dateString;
  }
};

const formatAmount = (amount: number): string => formatMoney(amount);

const normalizeValue = (value: string | null | undefined): string => {
  return value?.trim() ?? "";
};

const buildModeType = (
  mode: string | null | undefined,
  paymentType: string | null | undefined,
): string => {
  const normalizedMode = normalizeValue(mode);
  const normalizedType = normalizeValue(paymentType);
  if (!normalizedMode && !normalizedType) {
    return "";
  }
  if (!normalizedMode) {
    return normalizedType;
  }
  if (!normalizedType) {
    return normalizedMode;
  }
  return `${normalizedMode} · ${normalizedType}`;
};

const buildPipeLine = (cells: (string | null | undefined)[]): string => {
  return cells.map((cell) => normalizeValue(cell)).filter(Boolean).join(" | ");
};

const sortRowsByDateAsc = <T extends { date: string }>(rows: T[]): T[] => {
  return [...rows].sort((left, right) => left.date.localeCompare(right.date));
};

const buildHeader = (name: string, title: string, period: string): string[] => {
  return [
    `*${name}*`,
    `*${title}*`,
    `*Period: ${period}*`,
    STATEMENT_SEPARATOR,
  ];
};

const buildFooter = (
  totalLabel: string,
  totalAmount: number,
  entryCount: number,
): string[] => {
  return [
    STATEMENT_SEPARATOR,
    `*${totalLabel}: ${formatAmount(totalAmount)} | ${entryCount} entries*`,
    "",
    "_— Sent via Contractor Flow_",
  ];
};

const buildEmptyRows = (): string[] => {
  return ["No entries for selected period."];
};

export const normalizeWhatsAppPhone = ({
  phone,
  defaultCountryCode = "91",
}: WhatsAppOpenParams): string => {
  const digitsOnly = phone.replace(/\D/g, "");
  if (!digitsOnly) {
    throw new Error("Recipient phone format is invalid.");
  }
  const hadPlus = phone.trim().startsWith("+");
  const national = hadPlus ? digitsOnly : digitsOnly.replace(/^0/, "");
  if (national.length === 10) {
    return `${defaultCountryCode}${national}`;
  }
  return national;
};

export const buildPaymentNotification = (params: {
  workerName: string;
  amount: number;
  date: string;
  paymentMode: string;
  paymentType: string | null;
}): string => {
  const paymentTypeSuffix = params.paymentType ? ` as ${params.paymentType}` : "";
  return `Hi ${params.workerName}, payment of ${formatAmount(params.amount)} has been made on ${params.date} via ${params.paymentMode}${paymentTypeSuffix}.`;
};

export const buildSiteIncomeStatement = (params: {
  siteName: string;
  period: string;
  rows: SiteIncome[];
}): string => {
  const sortedRows = sortRowsByDateAsc(params.rows);
  const rowLines =
    sortedRows.length > 0
      ? sortedRows.map((row) =>
          buildPipeLine([
            formatStatementDate(row.date),
            formatAmount(row.amount),
            buildModeType(row.paymentMode, row.paymentType),
            row.description ?? null,
          ]),
        )
      : buildEmptyRows();
  const total = sortedRows.reduce((sum, row) => sum + row.amount, 0);
  return [
    ...buildHeader(params.siteName, "Income Statement", params.period),
    ...rowLines,
    ...buildFooter("Total", total, sortedRows.length),
  ].join("\n");
};

export const buildSiteExpenseStatement = (params: {
  siteName: string;
  period: string;
  rows: SiteExpense[];
}): string => {
  const sortedRows = sortRowsByDateAsc(params.rows);
  const rowLines =
    sortedRows.length > 0
      ? sortedRows.map((row) =>
          buildPipeLine([
            formatStatementDate(row.date),
            formatAmount(row.amount),
            row.category ?? null,
            row.description ?? null,
          ]),
        )
      : buildEmptyRows();
  const total = sortedRows.reduce((sum, row) => sum + row.amount, 0);
  return [
    ...buildHeader(params.siteName, "Expense Statement", params.period),
    ...rowLines,
    ...buildFooter("Total", total, sortedRows.length),
  ].join("\n");
};

export const buildSitePaymentStatement = (params: {
  siteName: string;
  period: string;
  rows: WorkerPaymentStatementRow[];
}): string => {
  const sortedRows = sortRowsByDateAsc(params.rows);
  const rowLines =
    sortedRows.length > 0
      ? sortedRows.map((row) =>
          buildPipeLine([
            formatStatementDate(row.date),
            formatAmount(row.amount),
            row.workerName ?? "Unknown worker",
            buildModeType(row.paymentMode, row.paymentType),
          ]),
        )
      : buildEmptyRows();
  const total = sortedRows.reduce((sum, row) => sum + row.amount, 0);
  return [
    ...buildHeader(params.siteName, "Worker Payments", params.period),
    ...rowLines,
    ...buildFooter("Total", total, sortedRows.length),
  ].join("\n");
};

export const buildWorkerPaymentStatement = (params: {
  workerName: string;
  period: string;
  rows: WorkerPaymentStatementRow[];
  summary: WorkerStatementSummary;
}): string => {
  const sortedRows = sortRowsByDateAsc(params.rows);
  const rowLines =
    sortedRows.length > 0
      ? sortedRows.map((row) =>
          buildPipeLine([
            formatStatementDate(row.date),
            formatAmount(row.amount),
            buildModeType(row.paymentMode, row.paymentType),
            row.siteName ?? "No site",
          ]),
        )
      : buildEmptyRows();
  const totalPaid = sortedRows.reduce((sum, row) => sum + row.amount, 0);
  return [
    ...buildHeader(params.workerName, "Payment Statement", params.period),
    ...rowLines,
    STATEMENT_SEPARATOR,
    `*Total Paid: ${formatAmount(totalPaid)} | ${sortedRows.length} entries*`,
    "",
    "*Summary*",
    `Present: ${params.summary.presentDays} days | Wage: ${formatAmount(params.summary.dailyWage)}/day`,
    `Earned: ${formatAmount(params.summary.totalEarned)} | Paid: ${formatAmount(params.summary.totalPaid)}`,
    `*Balance: ${formatAmount(params.summary.balance)}*`,
    "",
    "_— Sent via Contractor Flow_",
  ].join("\n");
};

export const openWhatsAppChat = async (
  phone: string,
  defaultCountryCode?: string,
): Promise<void> => {
  const normalizedPhone = normalizeWhatsAppPhone({
    phone,
    defaultCountryCode,
  });
  const url = `https://wa.me/${normalizedPhone}`;
  const canOpen = await Linking.canOpenURL(url);
  if (!canOpen) {
    throw new Error("Could not open WhatsApp.");
  }
  await Linking.openURL(url);
};

export const openWhatsAppWithMessage = async (params: {
  phone: string;
  message: string;
  defaultCountryCode?: string;
}): Promise<void> => {
  const normalizedPhone = normalizeWhatsAppPhone({
    phone: params.phone,
    defaultCountryCode: params.defaultCountryCode,
  });
  const url = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(params.message)}`;
  const canOpen = await Linking.canOpenURL(url);
  if (!canOpen) {
    throw new Error("Could not open WhatsApp.");
  }
  await Linking.openURL(url);
};

export const buildBillMessage = (params: {
  billNumber: string;
  docType?: "bill" | "quotation";
  siteName: string;
  total: number;
  paid: number;
  due: number;
  points?: number;
  feet?: number;
  labels?: { measure1Label: string; measure2Label: string };
}): string => {
  const l1 = params.labels?.measure1Label ?? "Points";
  const l2 = params.labels?.measure2Label ?? "Running ft";
  const parts = [params.points ? `${l1}: ${params.points}` : "", params.feet ? `${l2}: ${params.feet}` : ""].filter(Boolean);
  const measures = parts.length ? `\n${parts.join(", ")}` : "";
  return `${params.docType === "quotation" ? "Quotation" : "Bill"} ${params.billNumber} - ${params.siteName}${measures}\nTotal: ${formatBillMoney(params.total)}${params.docType !== "quotation" && params.paid > 0 ? `\nPaid: ${formatBillMoney(params.paid)}\nDue: ${formatBillMoney(params.due)}` : ""}`;
};
