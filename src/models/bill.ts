export type BillStatus = "draft" | "sent";
export type BillDocType = "bill" | "quotation";

export interface Bill {
  id: string;
  siteId: string;
  billNumber: string;
  title?: string | null;
  billDate: string;
  status: BillStatus;
  notes?: string | null;
  docType: BillDocType;
  sourceId?: string | null; // bill converted from a quotation: the quotation id
  /** @deprecated per-item rates replaced these; only read to backfill old backups */
  pointRate?: number;
  /** @deprecated see pointRate */
  footRate?: number;
  pdfUri?: string | null;
  sentAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BillArea {
  id: string;
  billId: string;
  name: string;
  sortOrder: number;
  repeatCount: number;
}

export type BillItemKind = "point" | "foot" | "extra";

export interface BillItem {
  id: string;
  billId: string;
  areaId: string;
  name: string;
  unit: string;
  qty: number;
  rate: number;
  amount: number;
  sortOrder: number;
  kind: BillItemKind;
  feet?: number | null;
  groupLabel?: string | null;
  noteText?: string | null;
}

export interface BillCatalogItem {
  id: string;
  name: string;
  kind: "point" | "foot";
  unit: string;
  defaultRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface BillTemplate {
  id: string;
  name: string;
  sortOrder: number;
}

export interface BillTemplateItem {
  id: string;
  templateId: string;
  name: string;
  kind: "point" | "foot";
  groupLabel?: string | null;
  sortOrder: number;
}
