import { BillRepository } from "@/repositories/BillRepository";
import { SiteRepository } from "@/repositories/SiteRepository";
import { buildBillHtml } from "@/utils/billPdf";
import { BillService } from "./BillService";
import { BusinessDetailsService } from "./BusinessDetailsService";
import { PdfService } from "./PdfService";

export const generateBillPdf = async (billId: string): Promise<string> => {
  const { bill, areas, items, paid } = await BillService.getBillSummary(billId);
  const site = await SiteRepository.getById(bill.siteId);
  if (!site) throw new Error("Site not found");
  const business = await BusinessDetailsService.get();
  const labels = await BusinessDetailsService.getLabels();
  const html = buildBillHtml({ bill, site, areas, items, business, paid, labels });

  const uri = await PdfService.htmlToPdfFile(html, "bills", `${bill.billNumber}.pdf`);
  await BillRepository.update(billId, { pdfUri: uri });
  return uri;
};

export const shareBillPdf = async (billId: string): Promise<void> => {
  const bill = await BillRepository.getById(billId);
  if (!bill) throw new Error("Bill not found");
  // Always regenerate: Paid/Balance in the file must never be stale.
  const uri = await generateBillPdf(billId);
  await PdfService.sharePdf(uri, `Share ${bill.billNumber}`);
};

export const deleteBillPdf = PdfService.deletePdf;

export const BillPdfService = { generateBillPdf, shareBillPdf, deleteBillPdf };
