import { RowIcon } from "@/screens/Settings/RowGroup";
import {
  ActionSheet,
  AppCard,
  AppScreen,
  AppText,
  ListItem,
  PeriodPicker,
  ScreenHeader,
  SectionHeader,
  showError,
  showSuccess,
} from "@/components";
import { useAppTheme } from "@/theme";
import {
  SiteExpenseRepository,
  SiteIncomeRepository,
  SiteRepository,
  WorkerPaymentRepository,
  WorkerRepository,
} from "@/repositories";
import { getCurrentMonth } from "@/utils/date";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { saveToDevice, type DeliverMode } from "@/services/FileSaveService";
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
    row
      .map((cell) => (/^[=+\-@]/.test(cell) ? `'${cell}` : cell)) // CSV injection guard
      .map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","),
  );
  return [headerRow, ...csvRows].join("\n");
};

// Returns the folder name when saved, null when shared or the save was cancelled.
const deliverCsvFile = async (fileName: string, csv: string, mode: DeliverMode): Promise<string | null> => {
  const baseDir = Paths.document ?? Paths.cache;
  const file = new File(baseDir, fileName);
  await file.write(csv);
  if (mode === "save") return saveToDevice(file.uri, fileName, "text/csv");
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: "text/csv",
      dialogTitle: "Export CSV",
    });
  }
  return null;
};

export const ExportScreen: React.FC<Props> = ({ navigation }) => {
  const [monthForExport, setMonthForExport] =
    useState<string>(getCurrentMonth());
  const [exportingType, setExportingType] = useState<ExportingType>(null);
  const [lastExport, setLastExport] = useState<string | null>(null);
  const [pending, setPending] = useState<{ name: string; csv: string; done: string } | null>(null);
  const { theme } = useAppTheme();

  const deliver = async (mode: DeliverMode): Promise<void> => {
    if (!pending) return;
    try {
      const folder = await deliverCsvFile(pending.name, pending.csv, mode);
      if (mode === "save" && !folder) return;
      const message = folder ? `Saved to ${folder}.` : pending.done;
      showSuccess(message);
      setLastExport(message);
    } catch (error) {
      console.error(error);
      showError("Could not export the file.");
    }
  };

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
        setPending({ name: `site_income_${monthForExport}.csv`, csv, done: `Income file for ${monthForExport} is ready.` });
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
        setPending({ name: `site_expenses_${monthForExport}.csv`, csv, done: `Expenses file for ${monthForExport} is ready.` });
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
        setPending({ name: `worker_payments_${monthForExport}.csv`, csv, done: `Worker payments file for ${monthForExport} is ready.` });
      } catch (error) {
        console.error(error);
        showError("Could not export worker payments.");
      }
    });
  };

  const rows: {
    type: Exclude<ExportingType, null>;
    title: string;
    subtitle: string;
    run: () => Promise<void>;
  }[] = [
    {
      type: "income",
      title: "Site income",
      subtitle: "Money received from clients, by site and date",
      run: exportIncome,
    },
    {
      type: "expenses",
      title: "Site expenses",
      subtitle: "Money spent on each site, by date",
      run: exportExpenses,
    },
    {
      type: "workerPayments",
      title: "Worker payments",
      subtitle: "Advances and settlements paid to workers",
      run: exportWorkerPayments,
    },
  ];

  return (
    <AppScreen scroll>
      <ScreenHeader title="Export data" onBack={() => navigation.goBack()} />
      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.xxxl,
        }}
      >
        <SectionHeader title="Month" />
        <PeriodPicker
          mode="year-month"
          label="Export month"
          month={monthForExport}
          onChange={(month) => {
            setMonthForExport(month);
            setLastExport(null);
          }}
        />
        <SectionHeader
          title="Choose a file"
          style={{ marginTop: theme.spacing.lg }}
        />
        <AppText
          variant="caption"
          tone="secondary"
          style={{ marginBottom: theme.spacing.sm }}
        >
          Each file is a spreadsheet (CSV) for the month above. Tap one, then
          pick where to send or save it.
        </AppText>
        <AppCard style={{ padding: 0, overflow: "hidden" }}>
          {rows.map((row, index) => (
            <ListItem
              key={row.type}
              title={exportingType === row.type ? "Preparing file..." : row.title}
              subtitle={row.subtitle}
              leading={<RowIcon name="export" />}
              chevron
              onPress={exportingType ? undefined : row.run}
              style={
                index > 0
                  ? {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: theme.colors.border,
                    }
                  : undefined
              }
            />
          ))}
        </AppCard>
        {lastExport ? (
          <AppText
            variant="body"
            tone="success"
            accessibilityLiveRegion="polite"
            style={{ marginTop: theme.spacing.md }}
          >
            {lastExport}
          </AppText>
        ) : null}
      </View>
      <ActionSheet
        visible={!!pending}
        title="Export file"
        onClose={() => setPending(null)}
        options={[
          { label: "Share", hint: "Send it from another app", onPress: () => void deliver("share") },
          { label: "Save to device", hint: "Keep a copy in a folder you choose", onPress: () => void deliver("save") },
        ]}
      />
    </AppScreen>
  );
};
