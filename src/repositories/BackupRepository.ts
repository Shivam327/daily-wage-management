import type { BackupPayload } from "@/models";
import { executeSql } from "./common";
import { WorkerRepository } from "./WorkerRepository";
import { SiteRepository } from "./SiteRepository";
import { SiteTypeRepository } from "./SiteTypeRepository";
import { SiteIncomeRepository } from "./SiteIncomeRepository";
import { SiteExpenseRepository } from "./SiteExpenseRepository";
import { WorkerPaymentRepository } from "./WorkerPaymentRepository";
import { AttendanceRepository } from "./AttendanceRepository";
const tableName = "attendance";
const baseQuery = `SELECT * FROM ${tableName}`;

export const BackupRepository = {
  async getFullBackupPayload(): Promise<BackupPayload> {
    const workers = await WorkerRepository.list();
    const sites = await SiteRepository.list();
    const siteTypes = await SiteTypeRepository.list();
    const siteIncome = await SiteIncomeRepository.listAll();
    const siteExpenses = await SiteExpenseRepository.listAll();
    const workerPayments = await WorkerPaymentRepository.listAll();
    const attendance = await executeSql<any>(`${baseQuery};`);

    return {
      workers,
      sites,
      siteTypes,
      attendance: attendance.rows._array ?? [],
      siteIncome,
      siteExpenses,
      workerPayments,
    };
  },

  async clearAllData(): Promise<void> {
    await executeSql("DELETE FROM worker_payments;");
    await executeSql("DELETE FROM attendance;");
    await executeSql("DELETE FROM site_income;");
    await executeSql("DELETE FROM site_expenses;");
    await executeSql("DELETE FROM sites;");
    await executeSql("DELETE FROM workers;");
    await executeSql("DELETE FROM site_types WHERE isDefault = 0;");
    await SiteTypeRepository.seedDefaults();
  },

  async restoreFromBackupPayload(payload: BackupPayload): Promise<void> {
    await this.clearAllData();

    for (const siteType of payload.siteTypes) {
      try {
        await SiteTypeRepository.create(siteType);
      } catch (error) {
        console.warn("Skipping duplicate site type", siteType.name, error);
      }
    }
    for (const worker of payload.workers) {
      await WorkerRepository.create(worker);
    }
    for (const site of payload.sites) {
      await SiteRepository.create(site);
    }
    for (const record of payload.attendance) {
      await AttendanceRepository.upsert(record);
    }
    for (const row of payload.siteIncome) {
      await SiteIncomeRepository.create(row);
    }
    for (const row of payload.siteExpenses) {
      await SiteExpenseRepository.create(row);
    }
    for (const row of payload.workerPayments) {
      await WorkerPaymentRepository.create(row);
    }
  },
};
