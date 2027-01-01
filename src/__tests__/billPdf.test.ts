jest.mock("@/db/database", () => ({
  executeSql: jest.fn(async () => ({ rows: { length: 0, _array: [] } })),
}));
jest.mock("@/services/BillPdfService", () => ({
  BillPdfService: { generateBillPdf: jest.fn(async () => { throw new Error("print failed"); }) },
}));

import type { Bill, BillArea, BillItem } from "@/models";
import { BillRepository } from "@/repositories/BillRepository";
import { BillService } from "@/services/BillService";
import { buildBillHtml } from "@/utils/billPdf";
import { buildBillMessage } from "@/utils/whatsapp";

const bill: Bill = {
  id: "b1", siteId: "s1", billNumber: "B-2026-001", title: null, billDate: "2026-12-31",
  docType: "bill", status: "draft", notes: null, pdfUri: null, sentAt: null, createdAt: "", updatedAt: "",
};
const areas: BillArea[] = [
  { id: "a1", billId: "b1", name: "Kitchen & <script>", sortOrder: 0, repeatCount: 4 },
  { id: "a2", billId: "b1", name: "Hall", sortOrder: 1, repeatCount: 1 },
  { id: "a3", billId: "b1", name: "EmptyArea", sortOrder: 2, repeatCount: 1 },
];
const line = (id: string, areaId: string, kind: "point" | "foot" | "extra", v: number, extra: Partial<BillItem> = {}): BillItem => ({
  id, billId: "b1", areaId, name: "Wire", unit: "", qty: kind === "point" ? v : 0, rate: 0,
  amount: kind === "extra" ? v : 0, sortOrder: 0, kind, feet: kind === "foot" ? v : null, ...extra,
});
const items = [
  line("i1", "a1", "point", 6, { groupLabel: "Mandir <i>", rate: 10 }),
  line("i2", "a1", "foot", 15, { rate: 2 }),
  line("i3", "a2", "point", 2, { rate: 20 }),
  line("i4", "a2", "extra", 500, { name: "Wi-Fi Wiring", noteText: "650 mtr & more" }),
];
const site = { name: "Villa", clientName: "Raj <b>&</b> Co", clientPhone: "9999999999", address: "MG Road" };

describe("buildBillHtml", () => {
  const html = buildBillHtml({ bill, site, areas, items, business: { businessName: "Shree", billNote: "Thanks" }, paid: 100 });

  it("has sections, totals, summary and the amount block", () => {
    // a1 each 6x10 + 15x2 = 90, x4 = 360; a2 2x20 = 40; labour 400; extra 500; total 900
    expect(html).toContain("Total points");
    expect(html).toContain("I. Kitchen");
    expect(html).toContain("&times;4");
    expect(html).toContain("6 pts &times; 4 = 24");
    expect(html).toContain("Summary");
    expect(html).toContain("Grand total");
    expect(html).toContain("<th class=\"n\">Rate</th><th class=\"n\">Amount</th>");
    expect(html).toContain("₹90 &times; 4 = ₹360"); // area total with repeat
    expect(html).toContain("Labour total");
    expect(html).toContain("Extra work");
    expect(html).toContain("₹900"); // total
    expect(html).toContain("₹100"); // paid
    expect(html).toContain("₹800"); // balance
    expect(html).toContain("Thanks");
    expect(html).not.toContain("EmptyArea");
  });

  it("escapes user text including noteText; old groupLabel data is not printed", () => {
    expect(html).not.toContain("<script>");
    expect(html).toContain("Kitchen &amp; &lt;script&gt;");
    expect(html).toContain("Raj &lt;b&gt;&amp;&lt;/b&gt; Co");
    expect(html).not.toContain("Mandir");
    expect(html).toContain("650 mtr &amp; more");
  });

  it("does not print unfilled (zero) lines", () => {
    const h = buildBillHtml({ bill, site, areas, items: [...items, line("z", areas[0].id, "point", 0, { name: "UnfilledLine" })], business: {}, paid: 0 });
    expect(h).not.toContain("UnfilledLine");
  });

  it("uses custom measure labels", () => {
    const h = buildBillHtml({ bill, site, areas, items, business: {}, paid: 0, labels: { measure1Label: "Fixtures", measure1Unit: "nos", measure2Label: "Pipe", measure2Unit: "m" } });
    expect(h).toContain("Total fixtures");
    expect(h).toContain("60 m");
  });

  it("quotation: QUOTATION heading, Total only, no Paid / Balance due", () => {
    const q = buildBillHtml({ bill: { ...bill, docType: "quotation", billNumber: "Q-2026-001" }, site, areas, items, business: {}, paid: 0 });
    expect(q).toContain("QUOTATION");
    expect(q).not.toContain(">BILL<");
    expect(q).toContain("₹900");
    expect(q).not.toContain("Paid");
    expect(q).not.toContain("Balance due");
    expect(html).toContain(">BILL<");
  });

  it("omits the notes block when empty", () => {
    expect(html).not.toContain("<h2>Notes</h2>");
    const withNotes = buildBillHtml({ bill: { ...bill, notes: "Pay soon" }, site, areas, items, business: {}, paid: 0 });
    expect(withNotes).toContain("<h2>Notes</h2>");
  });
});

describe("buildBillMessage", () => {
  it("formats a short message", () => {
    expect(buildBillMessage({ billNumber: "B-2026-001", siteName: "Villa", total: 15000, paid: 4000, due: 11000 }))
      .toMatch(/^Bill B-2026-001 - Villa\nTotal: .*15,000\nPaid: .*4,000\nDue: .*11,000$/);
  });

  it("hides Paid and Due until something is paid", () => {
    const m = buildBillMessage({ billNumber: "B-1", siteName: "V", total: 100, paid: 0, due: 100 });
    expect(m).not.toMatch(/Paid|Due/);
    expect(buildBillHtml({ bill, site, areas, items, business: {}, paid: 0 })).not.toContain("Balance due");
  });

  it("says Quotation for quotations", () => {
    expect(buildBillMessage({ billNumber: "Q-1", docType: "quotation", siteName: "V", total: 1, paid: 0, due: 1 })).toMatch(/^Quotation Q-1/);
  });

  it("keeps paise and mentions points/feet", () => {
    const m = buildBillMessage({ billNumber: "B-1", siteName: "V", total: 37.5, paid: 0, due: 37.5, points: 24, feet: 60 });
    expect(m).toContain("Points: 24, Running ft: 60");
    expect(m.replace(/\s/g, "")).toContain("Total:₹37.50");
  });
});

describe("BillService.markSent", () => {
  it("still marks sent when PDF generation fails", async () => {
    jest.spyOn(BillRepository, "getFull").mockResolvedValue({ bill, areas, items } as any);
    const update = jest.spyOn(BillRepository, "update").mockResolvedValue(undefined);
    jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(BillService.markSent("b1")).resolves.toBeUndefined();
    expect(update).toHaveBeenCalledWith("b1", expect.objectContaining({ status: "sent" }));
  });
});

describe("formatBillMoney", () => {
  it("says Quotation for quotations", () => {
    expect(buildBillMessage({ billNumber: "Q-1", docType: "quotation", siteName: "V", total: 1, paid: 0, due: 1 })).toMatch(/^Quotation Q-1/);
  });

  it("keeps paise only when present so lines add up", () => {
    const { formatBillMoney } = require("@/utils/formatters");
    expect(formatBillMoney(37.5).replace(/\s/g, "")).toBe("₹37.50");
    expect(formatBillMoney(1200).replace(/\s/g, "")).toBe("₹1,200");
  });
});

describe("buildStatementHtml", () => {
  const { buildStatementHtml } = require("@/utils/statementPdf");
  const html = buildStatementHtml(
    ["*Ravi <b>*", "*Period: Dec*", "————————————————", "12 Dec | ₹500 | Cash", "13 Dec | ₹300", "————————————————", "*Total Paid: ₹800 | 2 entries*", "_— Sent via Contractor Flow_"].join("\n"),
  );
  it("makes a table of pipe rows, rules, bold lines, and escapes text", () => {
    expect(html).toContain("<tr><td>12 Dec</td><td>₹500</td><td>Cash</td></tr>");
    expect(html).toContain("<hr>");
    expect(html).toContain("<strong>Total Paid: ₹800 | 2 entries</strong>");
    expect(html).toContain("<em>— Sent via Contractor Flow</em>");
    expect(html).toContain("Ravi &lt;b&gt;");
  });
});

describe("bill PDF revision stamp", () => {
  const build = (b: Bill) => buildBillHtml({ bill: b, site, areas, items, business: { businessName: "Shree" }, paid: 0 });
  it("shows Updated only after an edit following the send", () => {
    const sent = { ...bill, status: "sent" as const, sentAt: "2026-12-31T10:00:00.000Z", updatedAt: "2026-12-31T10:00:00.000Z" };
    expect(build(sent)).not.toContain("Updated");
    expect(build({ ...sent, updatedAt: "2027-01-02T10:00:00.000Z" })).toContain("Updated");
  });
});

describe("bill PDF measure columns", () => {
  const pointsOnly = items.filter((i) => i.kind !== "foot");
  it("drops the length column when no line uses it", () => {
    const html = buildBillHtml({ bill, site, areas, items: pointsOnly, business: { businessName: "Shree" }, paid: 0 });
    expect(html).not.toContain("Running ft");
    expect(html).toContain("Points");
  });
  it("keeps both columns when both kinds are present", () => {
    expect(buildBillHtml({ bill, site, areas, items, business: { businessName: "Shree" }, paid: 0 })).toContain("Running ft");
  });
});
