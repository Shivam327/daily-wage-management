import { normalizeWhatsAppPhone } from "@/utils/whatsapp";
import { validateAmountIsPositive, validatePhoneFormat } from "@/utils/validation";
import { round2, formatPhoneDisplay, formatDateLong } from "@/utils/formatters";
import { filterSortRows, getMonthRange } from "@/utils/statement";

describe("normalizeWhatsAppPhone", () => {
  it("adds 91 to 10 digits, strips leading 0", () => {
    expect(normalizeWhatsAppPhone({ phone: "9876543210" })).toBe("919876543210");
    expect(normalizeWhatsAppPhone({ phone: "09876543210" })).toBe("919876543210");
  });
  it("keeps +91 numbers as-is", () => {
    expect(normalizeWhatsAppPhone({ phone: "+91 98765-43210" })).toBe("919876543210");
  });
  it("throws without digits", () => {
    expect(() => normalizeWhatsAppPhone({ phone: "abc" })).toThrow();
  });
});

describe("validatePhoneFormat", () => {
  it("accepts valid", () => {
    expect(validatePhoneFormat("+91 98765-43210")).toBeNull();
    expect(validatePhoneFormat("09876543210")).toBeNull();
  });
  it("rejects letters, short, long, empty", () => {
    expect(validatePhoneFormat("98765abc10")).not.toBeNull();
    expect(validatePhoneFormat("1234")).not.toBeNull();
    expect(validatePhoneFormat("1".repeat(16))).not.toBeNull();
    expect(validatePhoneFormat("")).not.toBeNull();
  });
});

describe("validateAmountIsPositive", () => {
  it.each([Infinity, NaN, 1e300, 0, -1])("rejects %p", (v) => {
    expect(validateAmountIsPositive(v)).not.toBeNull();
  });
  it("accepts 12.5", () => expect(validateAmountIsPositive(12.5)).toBeNull());
});

it("round2", () => {
  expect(round2(0.1 + 0.2)).toBe(0.3);
  expect(round2(12.345678)).toBe(12.35);
  expect(round2(5)).toBe(5);
});

describe("statement", () => {
  it("getMonthRange handles leap and short months", () => {
    expect(getMonthRange("2024-02")).toEqual({ startDate: "2024-02-01", endDate: "2024-02-29" });
    expect(getMonthRange("2025-02").endDate).toBe("2025-02-28");
    expect(getMonthRange("2025-12").endDate).toBe("2025-12-31");
  });
  const rows = [
    { date: "2025-01-05", amount: 10, paymentMode: "Cash" },
    { date: "2025-01-20", amount: 30, paymentMode: "UPI" },
    { date: "2025-02-01", amount: 20, paymentMode: "Cash" },
  ];
  const base = { dateFrom: "2025-01-01", dateTo: "2025-01-31", sortKey: "date-desc" as const };
  it("filters by range and mode, sorts", () => {
    expect(filterSortRows(rows, base).map((r) => r.amount)).toEqual([30, 10]);
    expect(filterSortRows(rows, { ...base, sortKey: "amount-asc" }).map((r) => r.amount)).toEqual([10, 30]);
    expect(filterSortRows(rows, { ...base, modes: ["Cash"] })).toHaveLength(1);
  });
});

describe("display formatters", () => {
  it("formats phones for display", () => {
    expect(formatPhoneDisplay("9867255145")).toBe("+91 98672 55145");
    expect(formatPhoneDisplay("+91 98672-55145")).toBe("+91 98672 55145");
    expect(formatPhoneDisplay("09867255145")).toBe("+91 98672 55145");
    expect(formatPhoneDisplay("+1 415 555 0100")).toBe("+1 415 555 0100");
  });
  it("formats long dates", () => {
    expect(formatDateLong("2026-12-30")).toBe("Wed, 30 Dec 2026");
    expect(formatDateLong("bad")).toBe("bad");
  });
});
