import type { Worker } from "./worker";
import type { Site } from "./site";
import type { SiteType } from "./siteType";
import type { Attendance } from "./attendance";
import type { SiteIncome } from "./siteIncome";
import type { SiteExpense } from "./siteExpense";
import type { WorkerPayment } from "./workerPayment";
import type { Bill, BillArea, BillItem, BillCatalogItem, BillTemplate, BillTemplateItem } from "./bill";

export interface BackupPayload {
  workers: Worker[];
  sites: Site[];
  siteTypes: SiteType[];
  attendance: Attendance[];
  siteIncome: SiteIncome[];
  siteExpenses: SiteExpense[];
  workerPayments: WorkerPayment[];
  // optional: backups made before billing do not have these
  bills?: Bill[];
  billAreas?: BillArea[];
  billItems?: BillItem[];
  billCatalogItems?: BillCatalogItem[];
  billTemplates?: BillTemplate[];
  billTemplateItems?: BillTemplateItem[];
  // business details + default rates (meta keys)
  businessSettings?: Record<string, string>;
}

export interface BackupEnvelope {
  version: number;
  createdAt: string;
  payload: BackupPayload;
}


