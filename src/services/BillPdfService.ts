import { BillRepository } from "@/repositories/BillRepository";
import { SiteRepository } from "@/repositories/SiteRepository";
import { billPaid } from "@/utils/billMath";
import { buildBillHtml } from "@/utils/billPdf";
import { safeFileName } from "@/utils/formatters";
import { BusinessDetailsService } from "./BusinessDetailsService";
import type { DeliverMode } from "./FileSaveService";
import { PdfService } from "./PdfService";

export const generateBillPdf = async (billId: string): Promise<string> => {
  const full = await BillRepository.getFull(billId);
  if (!full) throw new Error("Bill not found");
  const { bill, areas, items } = full;
  const paid = billPaid(await BillRepository.listIncomeForBill(billId));
  const site = await SiteRepository.getById(bill.siteId);
  if (!site) throw new Error("Site not found");
  const business = await BusinessDetailsService.get();
  const labels = await BusinessDetailsService.getLabels();
  const html = buildBillHtml({ bill, site, areas, items, business, paid, labels });

  const uri = await PdfService.htmlToPdfFile(html, "bills", `${safeFileName(`${bill.docType === "quotation" ? "Quotation" : "Bill"} ${bill.billNumber} - ${site.name}`)}.pdf`);
  await BillRepository.update(billId, { pdfUri: uri });
  return uri;
};

// Returns the folder name when saved to the device, null when shared or the save was cancelled.
export const deliverBillPdf = async (billId: string, mode: DeliverMode): Promise<string | null> => {
  const bill = await BillRepository.getById(billId);
  if (!bill) throw new Error("Bill not found");
  // Always regenerate: Paid/Balance in the file must never be stale.
  const uri = await generateBillPdf(billId);
  const title = `${bill.docType === "quotation" ? "Quotation" : "Bill"} ${bill.billNumber}`;
  return PdfService.deliverPdf(uri, decodeURIComponent(uri.split("/").pop() ?? `${title}.pdf`), title, mode);
};

export const deleteBillPdf = PdfService.deletePdf;

export const BillPdfService = { generateBillPdf, deliverBillPdf, deleteBillPdf };
