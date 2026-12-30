import {
  AppButton,
  AppContentContainer,
  AppHeader,
  AppScreen,
  AppSectionCard,
  AppText,
  showError,
  showSuccess,
  YearMonthSelector,
} from "@/components";
import {
  SiteExpenseRepository,
  SiteIncomeRepository,
  SiteRepository,
  WorkerPaymentRepository,
  WorkerRepository,
} from "@/repositories";
import { getCurrentMonth } from "@/utils/date";
import { StackScreenProps } from "@react-navigation/stack";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

type MoreStackParamList = {
  MoreHome: undefined;
  Insights: undefined;
  Settings: undefined;
  Export: undefined;
};

type Props = StackScreenProps<MoreStackParamList, "Export">;

type ExportingType = "income" | "expenses" | "workerPayments" | null;

const buildCsv = (
  headers: readonly string[],
  rows: readonly string[][],
): string => {
  const headerRow = headers.join(",");
  const csvRows = rows.map((row) =>
    row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","),
  );
  return [headerRow, ...csvRows].join("\n");
};

const shareCsvFile = async (fileName: string, csv: string): Promise<void> => {
  const baseDir = Paths.document ?? Paths.cache;
  const file = new File(baseDir, fileName);
  await file.write(csv);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: "text/csv",
      dialogTitle: "Export CSV",
    });
  }
};

export const ExportScreen: React.FC<Props> = ({ navigation }) => {
  const [monthForExport, setMonthForExport] =
    useState<string>(getCurrentMonth());
  const [exportingType, setExportingType] = useState<ExportingType>(null);

  const runExport = async (
    type: Exclude<ExportingType, null>,
    executeExport: () => Promise<void>,
  ): Promise<void> => {
    if (exportingType) {
      return;
    }
    try {
      setExportingType(type);
      await executeExport();
    } finally {
      setExportingType(null);
    }
  };

  const exportIncome = async (): Promise<void> => {
    await runExport("income", async () => {
      try {
        const [incomes, sites] = await Promise.all([
          SiteIncomeRepository.listByMonth(monthForExport),
          SiteRepository.list(),
        ]);
        const siteMap = new Map(sites.map((site) => [site.id, site]));
        const csv = buildCsv(
          ["month", "date", "siteName", "clientName", "amount", "description"],
          incomes.map((income) => [
            income.month,
            income.date,
            siteMap.get(income.siteId)?.name ?? "Unknown",
            siteMap.get(income.siteId)?.clientName ?? "Unknown",
            String(income.amount),
            income.description ?? "",
          ]),
        );
        await shareCsvFile(`site_income_${monthForExport}.csv`, csv);
        showSuccess("Income export created.");
      } catch (error) {
        console.error(error);
        showError("Could not export income.");
      }
    });
  };

  const exportExpenses = async (): Promise<void> => {
    await runExport("expenses", async () => {
      try {
        const [expenses, sites] = await Promise.all([
          SiteExpenseRepository.listByMonth(monthForExport),
          SiteRepository.list(),
        ]);
        const siteMap = new Map(sites.map((site) => [site.id, site]));
        const csv = buildCsv(
          ["month", "date", "siteName", "amount", "description"],
          expenses.map((expense) => [
            expense.month,
            expense.date,
            siteMap.get(expense.siteId)?.name ?? "Unknown",
            String(expense.amount),
            expense.description ?? "",
          ]),
        );
        await shareCsvFile(`site_expenses_${monthForExport}.csv`, csv);
        showSuccess("Expense export created.");
      } catch (error) {
        console.error(error);
        showError("Could not export expenses.");
      }
    });
  };

  const exportWorkerPayments = async (): Promise<void> => {
    await runExport("workerPayments", async () => {
      try {
        const [payments, workers, sites] = await Promise.all([
          WorkerPaymentRepository.listByMonth(monthForExport),
          WorkerRepository.list(),
          SiteRepository.list(),
        ]);
        const workerMap = new Map(workers.map((worker) => [worker.id, worker]));
        const siteMap = new Map(sites.map((site) => [site.id, site]));
        const csv = buildCsv(
          ["month", "date", "workerName", "siteName", "amount", "description"],
          payments.map((payment) => [
            payment.month,
            payment.date,
            workerMap.get(payment.workerId)?.name ?? "Unknown",
            payment.siteId
              ? (siteMap.get(payment.siteId)?.name ?? "Unknown")
              : "",
            String(payment.amount),
            payment.description ?? "",
          ]),
        );
        await shareCsvFile(`worker_payments_${monthForExport}.csv`, csv);
        showSuccess("Worker payment export created.");
      } catch (error) {
        console.error(error);
        showError("Could not export worker payments.");
      }
    });
  };

  return (
    <AppScreen scroll>
      <AppContentContainer>
        <AppHeader
          title="Export data"
          leftIconName="back"
          onLeftPress={() => navigation.goBack()}
        />
        <AppSectionCard title="Select month">
          <YearMonthSelector
            label="Export month"
            month={monthForExport}
            onChange={setMonthForExport}
          />
        </AppSectionCard>
        <AppSectionCard title="Contracting exports">
          <AppText variant="caption" style={styles.hint}>
            Export monthly CSV files for income, expenses, and worker payments.
          </AppText>
          <View style={styles.buttonRow}>
            <AppButton
              title={
                exportingType === "income"
                  ? "Exporting..."
                  : "Export income CSV"
              }
              onPress={exportIncome}
              disabled={!!exportingType}
              fullWidth
            />
          </View>
          <View style={styles.buttonRow}>
            <AppButton
              title={
                exportingType === "expenses"
                  ? "Exporting..."
                  : "Export expenses CSV"
              }
              onPress={exportExpenses}
              disabled={!!exportingType}
              fullWidth
              variant="secondary"
            />
          </View>
          <View style={styles.buttonRow}>
            <AppButton
              title={
                exportingType === "workerPayments"
                  ? "Exporting..."
                  : "Export worker payments CSV"
              }
              onPress={exportWorkerPayments}
              disabled={!!exportingType}
              fullWidth
              variant="secondary"
            />
          </View>
        </AppSectionCard>
      </AppContentContainer>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  hint: {
    marginBottom: 8,
  },
  buttonRow: {
    marginTop: 10,
  },
});
