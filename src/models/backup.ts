import type { Worker } from "./worker";
import type { Site } from "./site";
import type { SiteType } from "./siteType";
import type { Attendance } from "./attendance";
import type { SiteIncome } from "./siteIncome";
import type { SiteExpense } from "./siteExpense";
import type { WorkerPayment } from "./workerPayment";

export interface BackupPayload {
  workers: Worker[];
  sites: Site[];
  siteTypes: SiteType[];
  attendance: Attendance[];
  siteIncome: SiteIncome[];
  siteExpenses: SiteExpense[];
  workerPayments: WorkerPayment[];
}

export interface BackupEnvelope {
  version: number;
  createdAt: string;
  payload: BackupPayload;
}


