import {
  AppCard,
  AppIcon,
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
  const [lastExport, setLastExport] = useState<string | null>(null);
  const { theme } = useAppTheme();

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
        showSuccess(`Income file for ${monthForExport} is ready.`);
        setLastExport(`Income file for ${monthForExport} is ready.`);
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
        showSuccess(`Expenses file for ${monthForExport} is ready.`);
        setLastExport(`Expenses file for ${monthForExport} is ready.`);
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
        showSuccess(`Worker payments file for ${monthForExport} is ready.`);
        setLastExport(`Worker payments file for ${monthForExport} is ready.`);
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
              leading={
                <AppIcon name="export" size={24} color={theme.colors.primary} />
              }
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
    </AppScreen>
  );
};
