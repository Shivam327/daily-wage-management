jest.mock("@/services/BillPdfService", () => ({
  BillPdfService: { generateBillPdf: jest.fn(async () => "file:///x.pdf") },
}));
jest.mock("@/db/database", () => ({
  executeSql: jest.fn(async () => ({ rows: { length: 0, _array: [] } })),
}));

import { executeSql } from "@/db/database";
import { BackupRepository } from "@/repositories/BackupRepository";
import { BillRepository } from "@/repositories/BillRepository";
import { SiteIncomeRepository } from "@/repositories/SiteIncomeRepository";
import { BillService } from "@/services/BillService";
import { BillTemplateRepository } from "@/repositories/BillTemplateRepository";
import { DEFAULT_BILL_CATALOG, DEFAULT_BILL_TEMPLATES, normaliseBillName } from "@/constants/billCatalog";
import {
  applyTemplate,
  areaFeet,
  areaPoints,
  billDue,
  billFeet,
  billPoints,
  billTotal,
  deriveBillStatus,
  extraTotal,
  itemAmount,
  areaAmount,
  labourTotal,
  lineAmount,
  nextBillNumber,
  romanNumeral,
  summaryRows,
} from "@/utils/billMath";

const mkArea = (id: string, repeatCount = 1, sortOrder = 0) => ({ id, billId: "b", name: id, sortOrder, repeatCount });
const mkItem = (areaId: string, kind: "point" | "foot" | "extra", v: number, id = `${areaId}-${kind}-${v}`) => ({
  id, billId: "b", areaId, name: "x", unit: "", qty: kind === "point" ? v : 0, rate: 0,
  amount: kind === "extra" ? v : 0, sortOrder: 0, kind, feet: kind === "foot" ? v : null,
});
// Bathroom: 6 point lines (1 each) + 2 foot lines (10 ft, 5 ft), repeated x4
const bathroom = [1, 2, 3, 4, 5, 6].map((n) => mkItem("bath", "point", 1, `p${n}`)).concat([mkItem("bath", "foot", 10, "f1"), mkItem("bath", "foot", 5, "f2")]);

describe("billMath", () => {
  it("rounds line amounts and totals to 2 decimals", () => {
    expect(itemAmount(3, 33.335)).toBe(100.01);
    expect(itemAmount(2.5, 10)).toBe(25);
    expect(billDue(100, 120)).toBe(-20);
  });

  it("repeat x4 multiplies points and feet; feet never count as points", () => {
    const areas = [mkArea("bath", 4)];
    expect(areaPoints(bathroom, "bath", 4)).toBe(24);
    expect(areaFeet(bathroom, "bath", 4)).toBe(60);
    expect(billPoints(areas, bathroom)).toBe(24);
    expect(billFeet(areas, bathroom)).toBe(60);
  });

  it("per-line rates: different rate per line, repeat x4, rounding, extras", () => {
    const withRate = (i: any, rate: number) => ({ ...i, rate });
    const items = [
      withRate(mkItem("bath", "point", 2, "p1"), 100), // 200
      withRate(mkItem("bath", "point", 1, "p2"), 33.335), // 33.34
      withRate(mkItem("bath", "foot", 10, "f1"), 4.5), // 45
      mkItem("bath", "extra", 500, "e1"),
    ];
    expect(lineAmount(items[0])).toBe(200);
    expect(lineAmount(items[1])).toBe(33.34);
    expect(lineAmount(items[2])).toBe(45);
    expect(lineAmount(items[3])).toBe(0);
    expect(areaAmount(items, "bath", 1)).toBe(278.34);
    expect(areaAmount(items, "bath", 4)).toBe(1113.36);
    const areas = [mkArea("bath", 4)];
    expect(labourTotal(areas, items)).toBe(1113.36);
    expect(extraTotal(items)).toBe(500);
    expect(billTotal(areas, items)).toBe(1613.36);
    expect(billTotal(areas, [])).toBe(0);
    expect(summaryRows(areas, items)[0].amountTotal).toBe(1113.36);
  });

  it("summaryRows and romanNumeral", () => {
    const areas = [mkArea("bath", 4, 1), mkArea("hall", 1, 0)];
    const items = [...bathroom, mkItem("hall", "point", 3)];
    const rows = summaryRows(areas, items);
    expect(rows.map((r) => r.areaId)).toEqual(["hall", "bath"]);
    expect(rows[1]).toMatchObject({ repeatCount: 4, pointsEach: 6, pointsTotal: 24, feetTotal: 60 });
    expect([1, 4, 9, 14, 40, 8].map(romanNumeral)).toEqual(["I", "IV", "IX", "XIV", "XL", "VIII"]);
  });

  it("applyTemplate copies kind, ignores group, with empty quantities and fresh ids", () => {
    const tpl = [
      { name: "Fan", kind: "point" as const, groupLabel: null, sortOrder: 0 },
      { name: "Circuit", kind: "foot" as const, groupLabel: "Mandir", sortOrder: 1 },
    ];
    const a = applyTemplate(tpl, "b", "a1");
    const b = applyTemplate(tpl, "b", "a1");
    expect(a.map((i) => [i.kind, i.qty, i.feet ?? 0, i.groupLabel])).toEqual([["point", 0, 0, null], ["foot", 0, 0, null]]);
    expect(a[0].id).not.toBe(b[0].id);
    const priced = applyTemplate(tpl, "b", "a1", new Map([[normaliseBillName("Fan"), 120]]));
    expect(priced.map((i) => i.rate)).toEqual([120, 0]);
  });

  it("seed data: unique normalised catalogue names, bathroom template has 6 points + 2 feet", () => {
    const norm = DEFAULT_BILL_CATALOG.map((c) => normaliseBillName(c.name));
    expect(new Set(norm).size).toBe(norm.length);
    const bath = DEFAULT_BILL_TEMPLATES.find((t) => t.name === "Bathroom")!;
    expect(bath.items.filter((i) => i.kind === "point")).toHaveLength(6);
    expect(bath.items.filter((i) => i.kind === "foot")).toHaveLength(2);
    expect(DEFAULT_BILL_TEMPLATES.find((t) => t.name === "Library + Mandir")!.items.some((i) => i.groupLabel === "Mandir")).toBe(true);
  });

  it("derives status", () => {
    expect(deriveBillStatus("draft", 100, 100)).toBe("draft");
    expect(deriveBillStatus("sent", 100, 0)).toBe("sent");
    expect(deriveBillStatus("sent", 100, 40)).toBe("part_paid");
    expect(deriveBillStatus("sent", 100, 100)).toBe("paid");
    expect(deriveBillStatus("sent", 100, 150)).toBe("paid");
    expect(deriveBillStatus("sent", 0, 0)).toBe("sent");
  });

  it("phone end-to-end scenario: Bathroom x2 (3 pts @100, 10 ft @20) + 150 extra", () => {
    const areas = [mkArea("bath", 2)];
    const items = [
      { ...mkItem("bath", "point", 3, "sw"), rate: 100 },
      { ...mkItem("bath", "foot", 10, "wire"), rate: 20 },
      mkItem("bath", "extra", 150, "ex"),
    ];
    expect(billPoints(areas, items)).toBe(6);
    expect(billFeet(areas, items)).toBe(20);
    expect(billTotal(areas, items)).toBe(1150);
    expect(deriveBillStatus("sent", 1150, 500)).toBe("part_paid");
    expect(billDue(1150, 1150)).toBe(0);
    expect(deriveBillStatus("sent", 1150, 1250)).toBe("paid");
    expect(billDue(1150, 1250)).toBe(-100);
  });

  it("numbers bills per year, ignoring malformed", () => {
    expect(nextBillNumber([], 2026)).toBe("B-2026-001");
    expect(nextBillNumber(["B-2026-001", "B-2026-004", "B-2025-099", "junk", "B-2026-x"], 2026)).toBe("B-2026-005");
    expect(nextBillNumber(["B-2026-001"], 2027)).toBe("B-2027-001");
    expect(nextBillNumber(["B-2026-999"], 2026)).toBe("B-2026-1000");
    expect(nextBillNumber(["B-2026-007", "Q-2026-002"], 2026, "Q")).toBe("Q-2026-003");
  });
});

describe("restoreFromBackupPayload with billing", () => {
  const base = { workers: [], sites: [], siteTypes: [], attendance: [], siteIncome: [], siteExpenses: [], workerPayments: [] };
  const sqls = () => (executeSql as jest.Mock).mock.calls.map((c) => c[0] as string);

  it("accepts an old backup with no bill keys and does not force-seed", async () => {
    (executeSql as jest.Mock).mockClear();
    await expect(BackupRepository.restoreFromBackupPayload(base as any)).resolves.toBeUndefined();
    expect(sqls().some((s) => s.includes("INSERT OR IGNORE INTO bill_catalog_items"))).toBe(false);
    expect(sqls().some((s) => s.includes("INSERT OR IGNORE INTO bill_templates"))).toBe(false);
    expect(sqls().some((s) => s.includes("INSERT INTO bills"))).toBe(false);
  });

  it("restores an OLD payload (items without kind, no rates/repeat) with defaults", async () => {
    (executeSql as jest.Mock).mockClear();
    const bill = { id: "b1", siteId: "s", billNumber: "B-2026-001", billDate: "2026-01-01", status: "sent", createdAt: "x", updatedAt: "x" };
    await BackupRepository.restoreFromBackupPayload({
      ...base,
      bills: [bill],
      billAreas: [{ id: "a1", billId: "b1", name: "Hall", sortOrder: 0 }],
      billItems: [{ id: "i1", billId: "b1", areaId: "a1", name: "Wire", unit: "m", qty: 2, rate: 5, amount: 10, sortOrder: 0 }],
    } as any);
    const calls = (executeSql as jest.Mock).mock.calls;
    const areaCall = calls.find((c) => String(c[0]).includes("INSERT INTO bill_areas"))!;
    expect(areaCall[1][4]).toBe(1); // repeatCount
    const itemCall = calls.find((c) => String(c[0]).includes("INSERT INTO bill_items"))!;
    expect(itemCall[1][9]).toBe("point"); // kind
    const billCall = calls.find((c) => String(c[0]).includes("INSERT INTO bills"))!;
    expect(billCall[1].slice(-2)).toEqual(["bill", null]); // docType, sourceId
    expect(itemCall[1][6]).toBe(5); // existing line rate kept
  });

  it("backfills line rates from an old bill's pointRate/footRate, keeps docType/sourceId", async () => {
    (executeSql as jest.Mock).mockClear();
    const bill = { id: "b1", siteId: "s", billNumber: "Q-2026-001", billDate: "2026-01-01", status: "sent", createdAt: "x", updatedAt: "x", pointRate: 10, footRate: 2.5, docType: "quotation", sourceId: "src" };
    const it = { billId: "b1", areaId: "a1", name: "n", unit: "", qty: 0, amount: 0, sortOrder: 0 };
    await BackupRepository.restoreFromBackupPayload({
      ...base,
      bills: [bill],
      billAreas: [{ id: "a1", billId: "b1", name: "Hall", sortOrder: 0 }],
      billItems: [{ ...it, id: "p", kind: "point", rate: 0, qty: 3 }, { ...it, id: "f", kind: "foot", rate: 0, feet: 4 }, { ...it, id: "k", kind: "point", rate: 7, qty: 1 }],
    } as any);
    const calls = (executeSql as jest.Mock).mock.calls;
    const rates = calls.filter((c) => String(c[0]).includes("INSERT INTO bill_items")).map((c) => c[1][6]);
    expect(rates).toEqual([10, 2.5, 7]);
    const billCall = calls.find((c) => String(c[0]).includes("INSERT INTO bills"))!;
    expect(billCall[1].slice(-2)).toEqual(["quotation", "src"]);
  });

  it("round-trips the new keys: templates, template items, business settings", async () => {
    (executeSql as jest.Mock).mockClear();
    await BackupRepository.restoreFromBackupPayload({
      ...base,
      billTemplates: [{ id: "t1", name: "Bath", sortOrder: 0 }],
      billTemplateItems: [{ id: "ti1", templateId: "t1", name: "Fan", kind: "point", groupLabel: null, sortOrder: 0 }],
      businessSettings: { measure1Label: "Taps" },
    } as any);
    const all = sqls();
    expect(all.some((s) => s.includes("INTO bill_templates"))).toBe(true);
    expect(all.some((s) => s.includes("INTO bill_template_items"))).toBe(true);
    expect(all.some((s) => s.includes("INSERT OR REPLACE INTO meta"))).toBe(true);
    expect(all.findIndex((s) => s.includes("DELETE FROM bill_template_items"))).toBeLessThan(all.findIndex((s) => s.includes("DELETE FROM bill_templates")));
    (executeSql as jest.Mock).mockClear();
    const payload = await BackupRepository.getFullBackupPayload();
    expect(payload).toHaveProperty("billTemplates");
    expect(payload).toHaveProperty("billTemplateItems");
    expect(payload).toHaveProperty("businessSettings");
  });

  it("inserts bills, areas, items and catalogue when present", async () => {
    (executeSql as jest.Mock).mockClear();
    const bill = { id: "b1", siteId: "s", billNumber: "B-2026-001", billDate: "2026-01-01", status: "sent", createdAt: "x", updatedAt: "x" };
    await BackupRepository.restoreFromBackupPayload({
      ...base,
      bills: [bill],
      billAreas: [{ id: "a1", billId: "b1", name: "Hall", sortOrder: 0, repeatCount: 2 }],
      billItems: [{ id: "i1", billId: "b1", areaId: "a1", name: "Wire", unit: "m", qty: 2, rate: 5, amount: 10, sortOrder: 0, kind: "point" }],
      billCatalogItems: [{ id: "c1", name: "Wire", unit: "m", defaultRate: 5, createdAt: "x", updatedAt: "x" }],
    } as any);
    const all = sqls();
    expect(all.some((s) => s.includes("INSERT INTO bills"))).toBe(true);
    expect(all.some((s) => s.includes("INSERT INTO bill_areas"))).toBe(true);
    expect(all.some((s) => s.includes("INSERT INTO bill_items"))).toBe(true);
    expect(all.some((s) => s.includes("INSERT OR REPLACE INTO bill_catalog_items"))).toBe(true);
    expect(all.findIndex((s) => s.includes("DELETE FROM bill_items"))).toBeLessThan(all.findIndex((s) => s.includes("DELETE FROM sites")));
  });

  it("rejects a non-list bill key before any SQL", async () => {
    (executeSql as jest.Mock).mockClear();
    await expect(BackupRepository.restoreFromBackupPayload({ ...base, bills: {} } as any)).rejects.toThrow(/bills/);
    expect(executeSql).not.toHaveBeenCalled();
  });
});

describe("BillService guards", () => {
  afterEach(() => jest.restoreAllMocks());

  it("saveDraft rejects a sent bill", async () => {
    jest.spyOn(BillRepository, "getById").mockResolvedValue({ id: "b", status: "sent" } as any);
    const replace = jest.spyOn(BillRepository, "replaceAreasAndItems");
    await expect(BillService.saveDraft("b", { billDate: "2026-01-01", areas: [], items: [] })).rejects.toThrow(/locked/);
    expect(replace).not.toHaveBeenCalled();
  });

  it("recordPayment rejects amount <= 0 and creates a linked income otherwise", async () => {
    const create = jest.spyOn(SiteIncomeRepository, "create").mockResolvedValue();
    await expect(BillService.recordPayment({ billId: "b", amount: 0, date: "2026-03-05" })).rejects.toThrow();
    expect(create).not.toHaveBeenCalled();

    jest.spyOn(BillRepository, "getFull").mockResolvedValue({
      bill: { id: "b", siteId: "s", billNumber: "B-2026-007", status: "sent", docType: "bill" },
      areas: [mkArea("a")],
      items: [{ ...mkItem("a", "point", 1), rate: 100 }],
    } as any);
    jest.spyOn(BillRepository, "listIncomeForBill").mockResolvedValue([{ amount: 40 }] as any);
    const res = await BillService.recordPayment({ billId: "b", amount: 80, date: "2026-03-05" });
    expect(res.overpaid).toBe(true);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ billId: "b", siteId: "s", month: "2026-03", amount: 80, description: "Payment for B-2026-007" }));
  });

  it("markSent rejects a zero-total or empty bill", async () => {
    jest.spyOn(BillRepository, "getFull").mockResolvedValue({
      bill: { id: "b", status: "draft", docType: "bill" },
      areas: [mkArea("a")],
      items: [mkItem("a", "point", 5)],
    } as any);
    const update = jest.spyOn(BillRepository, "update").mockResolvedValue();
    await expect(BillService.markSent("b")).rejects.toThrow(/Add quantities and rates/);
    jest.spyOn(BillRepository, "getFull").mockResolvedValue({
      bill: { id: "b", status: "draft", docType: "bill" },
      areas: [],
      items: [],
    } as any);
    await expect(BillService.markSent("b")).rejects.toThrow(/Add quantities and rates/);
    expect(update).not.toHaveBeenCalled();
  });

  it("recordPayment rounds the amount", async () => {
    const create = jest.spyOn(SiteIncomeRepository, "create").mockResolvedValue();
    jest.spyOn(BillRepository, "getFull").mockResolvedValue({
      bill: { id: "b", siteId: "s", status: "sent", docType: "bill" },
      areas: [mkArea("a")],
      items: [{ ...mkItem("a", "point", 1), rate: 100 }],
    } as any);
    jest.spyOn(BillRepository, "listIncomeForBill").mockResolvedValue([]);
    await BillService.recordPayment({ billId: "b", amount: 10.005 + 0.0049, date: "2026-03-05" });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ amount: 10.01 }));
  });

  it("deleteEmptyDraftIfUntouched only removes a blank draft", async () => {
    const del = jest.spyOn(BillRepository, "delete").mockResolvedValue();
    const blank = { bill: { id: "b", status: "draft", title: "", notes: null }, areas: [], items: [] };
    jest.spyOn(BillRepository, "getFull").mockResolvedValueOnce(blank as any);
    expect(await BillService.deleteEmptyDraftIfUntouched("b")).toBe(true);
    jest.spyOn(BillRepository, "getFull").mockResolvedValueOnce({ ...blank, bill: { ...blank.bill, title: "Villa" } } as any);
    expect(await BillService.deleteEmptyDraftIfUntouched("b")).toBe(false);
    jest.spyOn(BillRepository, "getFull").mockResolvedValueOnce({ ...blank, areas: [mkArea("a")] } as any);
    expect(await BillService.deleteEmptyDraftIfUntouched("b")).toBe(false);
    expect(del).toHaveBeenCalledTimes(1);
  });

  it("duplicateAsNewVersion copies docType, repeat, kinds and remaps area ids in one transaction", async () => {
    jest.spyOn(BillRepository, "getFull").mockResolvedValue({
      bill: { id: "b", siteId: "s", billDate: "2026-01-01", title: "T", notes: null, docType: "quotation", status: "sent" },
      areas: [mkArea("a1", 4)],
      items: [{ ...mkItem("a1", "foot", 9), groupLabel: "Mandir" }],
    } as any);
    jest.spyOn(BillRepository, "nextNumber").mockResolvedValue("B-2026-002");
    jest.spyOn(BillRepository, "create").mockResolvedValue();
    const replace = jest.spyOn(BillRepository, "replaceAreasAndItemsRaw").mockResolvedValue();
    (executeSql as jest.Mock).mockClear();
    const draft = await BillService.duplicateAsNewVersion("b");
    expect(draft).toMatchObject({ docType: "quotation", status: "draft" });
    const [, areas, items] = replace.mock.calls[0];
    expect(areas[0]).toMatchObject({ repeatCount: 4 });
    expect(areas[0].id).not.toBe("a1");
    expect(items[0]).toMatchObject({ kind: "foot", groupLabel: "Mandir", feet: 9, areaId: areas[0].id });
    const sql = (executeSql as jest.Mock).mock.calls.map((c) => c[0]);
    expect(sql.filter((q) => q === "BEGIN;")).toHaveLength(1);
    expect(sql.filter((q) => q === "COMMIT;")).toHaveLength(1);
  });

  it("quotation: payment rejected, convert copies lines and links, needs sent", async () => {
    const q = { id: "q", siteId: "s", billDate: "2026-01-01", title: "T", notes: null, docType: "quotation", status: "sent" };
    const full = { bill: q, areas: [mkArea("a1", 2)], items: [{ ...mkItem("a1", "point", 3), rate: 9 }] };
    jest.spyOn(BillRepository, "getFull").mockResolvedValue(full as any);
    jest.spyOn(BillRepository, "getConvertedBillId").mockResolvedValue(null);
    jest.spyOn(BillRepository, "listIncomeForBill").mockResolvedValue([]);
    const create = jest.spyOn(SiteIncomeRepository, "create").mockResolvedValue();
    await expect(BillService.recordPayment({ billId: "q", amount: 5, date: "2026-03-05" })).rejects.toThrow(/quotation/);
    expect(create).not.toHaveBeenCalled();

    const next = jest.spyOn(BillRepository, "nextNumber").mockResolvedValue("B-2026-001");
    const made = jest.spyOn(BillRepository, "create").mockResolvedValue();
    const replace = jest.spyOn(BillRepository, "replaceAreasAndItemsRaw").mockResolvedValue();
    const id = await BillService.convertQuotationToBill("q");
    expect(next).toHaveBeenCalledWith(new Date().getFullYear(), "bill");
    expect(made.mock.calls[0][0]).toMatchObject({ id, docType: "bill", sourceId: "q", status: "draft" });
    const [, areas, items] = replace.mock.calls[0];
    expect(items[0]).toMatchObject({ qty: 3, rate: 9, areaId: areas[0].id });
    expect(items[0].id).not.toBe(full.items[0].id);

    jest.spyOn(BillRepository, "getFull").mockResolvedValue({ ...full, bill: { ...q, status: "draft" } } as any);
    await expect(BillService.convertQuotationToBill("q")).rejects.toThrow(/Send the quotation/);
  });

  it("numbers quotations with Q- via the repository", async () => {
    (executeSql as jest.Mock).mockResolvedValueOnce({ rows: { length: 1, _array: [{ billNumber: "Q-2026-004" }] } });
    expect(await BillRepository.nextNumber(2026, "quotation")).toBe("Q-2026-005");
  });

  it("deleteBill only deletes drafts", async () => {
    const del = jest.spyOn(BillRepository, "delete").mockResolvedValue();
    jest.spyOn(BillRepository, "getById").mockResolvedValue({ id: "b", status: "sent" } as any);
    await expect(BillService.deleteBill("b")).rejects.toThrow(/Only draft bills can be deleted/);
    expect(del).not.toHaveBeenCalled();
  });
});

describe("BillTemplateRepository", () => {
  it("saveFromArea drops extras and quantities", async () => {
    const create = jest.spyOn(BillTemplateRepository, "create").mockResolvedValue();
    const t = await BillTemplateRepository.saveFromArea("Bath", [
      { name: "Fan", kind: "point" },
      { name: "Wire", kind: "foot", groupLabel: "G" },
      { name: "Extra", kind: "extra" },
    ]);
    expect(t.name).toBe("Bath");
    expect(create.mock.calls[0][1]).toHaveLength(2);
    create.mockRestore();
  });
});

describe("catalogue bulk actions and seed counts", () => {
  const run = executeSql as jest.Mock;
  const sqls = () => run.mock.calls.map((c) => c[0] as string);

  it("bulkDelete deletes by ids in one transaction; empty is a no-op", async () => {
    const { BillCatalogRepository } = require("@/repositories/BillCatalogRepository");
    run.mockClear();
    await BillCatalogRepository.bulkDelete([]);
    expect(run).not.toHaveBeenCalled();
    await BillCatalogRepository.bulkDelete(["a", "b"]);
    expect(sqls()).toEqual(["BEGIN;", "DELETE FROM bill_catalog_items WHERE id IN (?,?);", "COMMIT;"]);
    expect(run.mock.calls[1][1]).toEqual(["a", "b"]);
  });

  it("bulkUpdate sets price and kind together, rounded, and ignores empty changes", async () => {
    const { BillCatalogRepository } = require("@/repositories/BillCatalogRepository");
    run.mockClear();
    await BillCatalogRepository.bulkUpdate(["a"], {});
    expect(run).not.toHaveBeenCalled();
    await BillCatalogRepository.bulkUpdate(["a", "b"], { defaultRate: 10.456, kind: "foot" });
    const upd = run.mock.calls.find((c) => String(c[0]).startsWith("UPDATE"))!;
    expect(upd[0]).toContain("defaultRate = ?, kind = ?, unit = ?, updatedAt = ?");
    expect(upd[1].slice(0, 3)).toEqual([10.46, "foot", "ft"]);
    expect(upd[1].slice(-2)).toEqual(["a", "b"]);
    expect(sqls()[sqls().length - 1]).toBe("COMMIT;");
  });

  it("seed returns rows inserted: count after minus before (0 when all exist)", async () => {
    const { seedBillCatalogV2, seedBillTemplates } = require("@/db/migrations");
    const counts = (seq: number[]) =>
      run.mockImplementation(async (sql: string) =>
        sql.includes("COUNT(*)") ? { rows: { length: 1, _array: [{ n: seq.shift() }] } } : { rows: { length: 0, _array: [] } },
      );
    counts([5, 12]);
    expect(await seedBillCatalogV2()).toBe(7);
    counts([4, 4]);
    expect(await seedBillTemplates()).toBe(0);
    run.mockImplementation(async () => ({ rows: { length: 0, _array: [] } }));
  });
});
