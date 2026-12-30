import type { BackupPayload } from "@/models";
import { executeSql, mapRows } from "./common";
import { inTransaction } from "@/db/migrations";
import { WorkerRepository } from "./WorkerRepository";
import { SiteRepository } from "./SiteRepository";
import { SiteTypeRepository } from "./SiteTypeRepository";
import { SiteIncomeRepository } from "./SiteIncomeRepository";
import { SiteExpenseRepository } from "./SiteExpenseRepository";
import { WorkerPaymentRepository } from "./WorkerPaymentRepository";
import { AttendanceRepository } from "./AttendanceRepository";
import { BillRepository } from "./BillRepository";
import { BillCatalogRepository } from "./BillCatalogRepository";
import { BillTemplateRepository } from "./BillTemplateRepository";
import { BusinessDetailsService } from "@/services/BusinessDetailsService";
const tableName = "attendance";
const baseQuery = `SELECT * FROM ${tableName}`;

const PAYLOAD_KEYS = [
  "workers",
  "sites",
  "siteTypes",
  "attendance",
  "siteIncome",
  "siteExpenses",
  "workerPayments",
] as const;

// added with billing: absent in old backups, so optional
const OPTIONAL_PAYLOAD_KEYS = ["bills", "billAreas", "billItems", "billCatalogItems", "billTemplates", "billTemplateItems"] as const;

const clearTables = async (): Promise<void> => {
  await executeSql("DELETE FROM bill_items;");
  await executeSql("DELETE FROM bill_areas;");
  await executeSql("DELETE FROM bills;");
  await executeSql("DELETE FROM bill_template_items;");
  await executeSql("DELETE FROM bill_templates;");
  await executeSql("DELETE FROM bill_catalog_items;");
  await executeSql("DELETE FROM worker_payments;");
  await executeSql("DELETE FROM attendance;");
  await executeSql("DELETE FROM site_income;");
  await executeSql("DELETE FROM site_expenses;");
  await executeSql("DELETE FROM sites;");
  await executeSql("DELETE FROM workers;");
  await executeSql("DELETE FROM site_types WHERE isDefault = 0;");
  await SiteTypeRepository.seedDefaults();
};

export const BackupRepository = {
  async getFullBackupPayload(): Promise<BackupPayload> {
    const workers = await WorkerRepository.list();
    const sites = await SiteRepository.list();
    const siteTypes = await SiteTypeRepository.list();
    const siteIncome = await SiteIncomeRepository.listAll();
    const siteExpenses = await SiteExpenseRepository.listAll();
    const workerPayments = await WorkerPaymentRepository.listAll();
    const attendance = await executeSql<any>(`${baseQuery};`);
    const bills = await BillRepository.listAll();
    const billAreas = mapRows<any>(await executeSql<any>("SELECT * FROM bill_areas;"));
    const billItems = mapRows<any>(await executeSql<any>("SELECT * FROM bill_items;"));
    const billCatalogItems = await BillCatalogRepository.list();
    const billTemplates = mapRows<any>(await executeSql<any>("SELECT * FROM bill_templates;"));
    const billTemplateItems = await BillTemplateRepository.listItems();
    const businessSettings = await BusinessDetailsService.exportAll();

    return {
      workers,
      sites,
      siteTypes,
      attendance: mapRows(attendance),
      siteIncome,
      siteExpenses,
      workerPayments,
      bills,
      billAreas,
      billItems,
      billCatalogItems,
      billTemplates,
      billTemplateItems,
      businessSettings,
    };
  },

  async clearAllData(): Promise<void> {
    await inTransaction(clearTables);
  },

  async restoreFromBackupPayload(payload: BackupPayload): Promise<void> {
    for (const key of PAYLOAD_KEYS) {
      if (!Array.isArray((payload as any)?.[key])) {
        throw new Error(`Invalid backup: "${key}" is missing or not a list`);
      }
    }

    for (const key of OPTIONAL_PAYLOAD_KEYS) {
      const v = (payload as any)?.[key];
      if (v !== undefined && !Array.isArray(v)) {
        throw new Error(`Invalid backup: "${key}" is not a list`);
      }
    }

    await inTransaction(async () => {
      await clearTables();
      for (const siteType of payload.siteTypes) {
        await SiteTypeRepository.upsert(siteType);
      }
      for (const worker of payload.workers) {
        await WorkerRepository.create(worker);
      }
      for (const site of payload.sites) {
        await SiteRepository.create(site);
      }
      for (const record of payload.attendance) {
        // absent rows are no longer stored; old backups may contain them
        if (record.status !== "present") continue;
        await AttendanceRepository.upsert(record);
      }
      for (const row of payload.siteIncome) {
        await SiteIncomeRepository.create(row);
      }
      for (const row of payload.bills ?? []) {
        await BillRepository.create(row);
      }
      for (const row of payload.billAreas ?? []) {
        await BillRepository.createArea(row);
      }
      // Old payloads priced lines by bill-level rates: copy them onto lines that have none.
      const oldRates = new Map((payload.bills ?? []).map((b) => [b.id, b]));
      for (const row of payload.billItems ?? []) {
        const b = oldRates.get(row.billId);
        const old = row.kind === "foot" ? b?.footRate : row.kind === "extra" ? 0 : b?.pointRate;
        await BillRepository.createItem(row.rate ? row : { ...row, rate: old || 0 });
      }
      // Old payloads have no catalogue/templates: leave them empty (starter pack is opt-in).
      for (const row of payload.billCatalogItems ?? []) {
        await BillCatalogRepository.upsert({ ...row, kind: row.kind ?? "point" });
      }
      for (const row of payload.billTemplates ?? []) {
        await BillTemplateRepository.createRaw(row);
      }
      for (const row of payload.billTemplateItems ?? []) {
        await BillTemplateRepository.createItemRaw(row);
      }
      await BusinessDetailsService.importAll(payload.businessSettings);
      for (const row of payload.siteExpenses) {
        await SiteExpenseRepository.create(row);
      }
      for (const row of payload.workerPayments) {
        await WorkerPaymentRepository.create(row);
      }
    });
  },
};
