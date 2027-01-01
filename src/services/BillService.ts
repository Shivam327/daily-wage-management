import { format } from "date-fns";
import type { Bill, BillArea, BillItem } from "@/models";
import { inTransaction } from "@/db/migrations";
import { BillRepository } from "@/repositories/BillRepository";
import { BillPdfService } from "./BillPdfService";
import { BusinessDetailsService } from "./BusinessDetailsService";
import { BillCatalogRepository } from "@/repositories/BillCatalogRepository";
import { BillTemplateRepository } from "@/repositories/BillTemplateRepository";
import { round2 } from "@/utils/formatters";
import { SiteIncomeRepository } from "@/repositories/SiteIncomeRepository";
import {
  isBillEditable,
  billDue,
  billPaid,
  billFeet,
  billPoints,
  billTotal,
  deriveBillStatus,
  extraTotal,
  labourTotal,
  newBillId,
  summaryRows,
  type SummaryRow,
  type BillDisplayStatus,
} from "@/utils/billMath";
import { validateAmountIsPositive } from "@/utils/validation";

export interface BillSummary {
  bill: Bill;
  areas: BillArea[];
  items: BillItem[];
  points: number;
  feet: number;
  extraTotal: number;
  labour: number;
  /** quotations: id of the bill created from it, else null */
  convertedToId: string | null;
  areaTotals: SummaryRow[];
  total: number;
  paid: number;
  due: number;
  status: BillDisplayStatus;
}

const requireFull = async (billId: string) => {
  const full = await BillRepository.getFull(billId);
  if (!full) throw new Error("Bill not found");
  return full;
};

export const BillService = {
  async getBillSummary(billId: string): Promise<BillSummary> {
    const { bill, areas, items } = await requireFull(billId);
    const points = billPoints(areas, items);
    const feet = billFeet(areas, items);
    const extras = extraTotal(items);
    const labour = labourTotal(areas, items);
    const total = billTotal(areas, items);
    const convertedToId = bill.docType === "quotation" ? await BillRepository.getConvertedBillId(billId) : null;
    const paid = billPaid(await BillRepository.listIncomeForBill(billId));
    return {
      bill,
      areas,
      items,
      points,
      feet,
      extraTotal: extras,
      labour,
      convertedToId,
      areaTotals: summaryRows(areas, items),
      total,
      paid,
      due: billDue(total, paid),
      status: deriveBillStatus(bill.status, total, paid),
    };
  },

  // Not re-entrant: callers already inside inTransaction use this directly.
  async createDraftRaw(input: {
    siteId: string;
    billDate: string;
    title?: string | null;
    notes?: string | null;
    docType?: Bill["docType"];
    sourceId?: string | null;
  }): Promise<Bill> {
    const docType = input.docType ?? "bill";
    const now = new Date().toISOString();
    const bill: Bill = {
      id: newBillId("bill"),
      siteId: input.siteId,
      billNumber: await BillRepository.nextNumber(Number(input.billDate.slice(0, 4)), docType),
      title: input.title || null,
      billDate: input.billDate,
      docType,
      sourceId: input.sourceId ?? null,
      status: "draft",
      notes: input.notes || null,
      pdfUri: null,
      sentAt: null,
      createdAt: now,
      updatedAt: now,
    };
    await BillRepository.create(bill);
    return bill;
  },

  async createDraft(input: {
    siteId: string;
    billDate: string;
    title?: string | null;
    notes?: string | null;
    docType?: Bill["docType"];
  }): Promise<Bill> {
    return inTransaction(() => BillService.createDraftRaw(input));
  },

  async saveDraft(
    billId: string,
    input: {
      title?: string | null;
      billDate: string;
      notes?: string | null;
      areas: BillArea[];
      items: BillItem[];
    },
  ): Promise<void> {
    const bill = await BillRepository.getById(billId);
    if (!bill) throw new Error("Bill not found");
    if (!isBillEditable(bill)) throw new Error("Sent quotations are locked. Duplicate as a new version to edit.");
    await inTransaction(async () => {
      await BillRepository.update(billId, {
        title: input.title || null,
        billDate: input.billDate,
        notes: input.notes || null,
        updatedAt: new Date().toISOString(),
      });
      await BillRepository.replaceAreasAndItemsRaw(billId, input.areas, input.items);
    });
  },

  async markSent(billId: string): Promise<void> {
    const { bill, areas, items } = await requireFull(billId);
    if (bill.status !== "draft") return;
    if (items.length === 0 || billTotal(areas, items) <= 0) {
      throw new Error("Add quantities and rates before sending this " + (bill.docType === "quotation" ? "quotation" : "bill"));
    }
    const now = new Date().toISOString();
    await BillRepository.update(billId, { status: "sent", sentAt: now, updatedAt: now });
    // The bill is already sent at this point: a PDF failure must not undo that.
    // pdfUri stays null, so shareBillPdf regenerates the file on demand.
    try {
      await BillPdfService.generateBillPdf(billId);
    } catch (error) {
      console.error("Bill PDF generation failed", error);
    }
  },

  async duplicateAsNewVersion(billId: string): Promise<Bill> {
    const { bill, areas, items } = await requireFull(billId);
    return inTransaction(async () => {
      const draft = await BillService.createDraftRaw({
        siteId: bill.siteId,
        billDate: bill.billDate,
        title: bill.title,
        notes: bill.notes,
        docType: bill.docType,
      });
      const areaIds = new Map<string, string>();
      const newAreas = areas.map((a) => {
        const id = newBillId("bill-area");
        areaIds.set(a.id, id);
        return { ...a, id, billId: draft.id };
      });
      const newItems = items.map((i) => ({
        ...i,
        id: newBillId("bill-item"),
        billId: draft.id,
        areaId: areaIds.get(i.areaId) ?? i.areaId,
      }));
      await BillRepository.replaceAreasAndItemsRaw(draft.id, newAreas, newItems);
      return draft;
    });
  },

  // Sent quotation -> new B- draft with copied areas/items (new ids; quantities and rates kept).
  async convertQuotationToBill(quotationId: string): Promise<string> {
    const { bill, areas, items } = await requireFull(quotationId);
    if (bill.docType !== "quotation") throw new Error("Only quotations can be converted");
    if (bill.status !== "sent") throw new Error("Send the quotation before converting it to a bill");
    if (await BillRepository.getConvertedBillId(quotationId)) throw new Error("This quotation is already converted");
    return inTransaction(async () => {
      const today = format(new Date(), "yyyy-MM-dd"); // local date, not UTC
      const draft = await BillService.createDraftRaw({
        siteId: bill.siteId,
        billDate: today,
        title: bill.title,
        notes: bill.notes,
        docType: "bill",
        sourceId: quotationId,
      });
      const areaIds = new Map<string, string>();
      const newAreas = areas.map((a) => {
        const id = newBillId("bill-area");
        areaIds.set(a.id, id);
        return { ...a, id, billId: draft.id };
      });
      const newItems = items.map((i) => ({
        ...i,
        id: newBillId("bill-item"),
        billId: draft.id,
        areaId: areaIds.get(i.areaId) ?? i.areaId,
      }));
      await BillRepository.replaceAreasAndItemsRaw(draft.id, newAreas, newItems);
      return draft.id;
    });
  },

  // Deletes only a draft nobody typed anything into (leaving the editor right after "New bill").
  async deleteEmptyDraftIfUntouched(billId: string): Promise<boolean> {
    const full = await BillRepository.getFull(billId);
    if (!full) return false;
    const { bill, areas, items } = full;
    if (bill.status !== "draft" || areas.length || items.length) return false;
    if (bill.title?.trim() || bill.notes?.trim()) return false;
    await BillRepository.delete(billId);
    return true;
  },

  async applyElectricalStarter(): Promise<void> {
    await BillCatalogRepository.seedDefaults();
    await BillTemplateRepository.seedDefaults();
    await BusinessDetailsService.setStarterChosen();
  },

  async markStarterChosen(): Promise<void> {
    await BusinessDetailsService.setStarterChosen();
  },

  async recordPayment(input: {
    billId: string;
    amount: number;
    date: string;
    paymentMode?: string | null;
    paymentType?: string | null;
    description?: string | null;
  }): Promise<{ overpaid: boolean }> {
    const amount = round2(input.amount);
    const error = validateAmountIsPositive(amount);
    if (error) throw new Error(error);
    const { bill, total, paid } = await BillService.getBillSummary(input.billId);
    if (bill.docType === "quotation") throw new Error("Payments cannot be recorded on a quotation. Convert it to a bill first.");
    const now = new Date().toISOString();
    await SiteIncomeRepository.create({
      id: newBillId("site-income"),
      siteId: bill.siteId,
      amount,
      date: input.date,
      month: input.date.slice(0, 7), // same derivation as SiteDetailScreen.handleSaveIncome
      paymentMode: input.paymentMode ?? null,
      paymentType: input.paymentType ?? null,
      description: [`Payment for ${bill.billNumber}`, input.description].filter(Boolean).join(" · "),
      billId: input.billId,
      createdAt: now,
      updatedAt: now,
    });
    return { overpaid: billDue(total, paid + amount) < 0 };
  },

  async deleteBill(billId: string): Promise<void> {
    const bill = await BillRepository.getById(billId);
    if (!bill) return;
    if (bill.status !== "draft") throw new Error("Only draft bills can be deleted");
    await BillRepository.delete(billId);
    if (bill.pdfUri) {
      try {
        await BillPdfService.deleteBillPdf(bill.pdfUri);
      } catch {} // best effort
    }
  },
};
