import {
  AppIcon,
  AppText,
  Avatar,
  SegmentedControl,
  SummaryCard,
  EmptyState,
  ErrorState,
  FAB,
  ListItem,
  showError,
  SkeletonRow,
} from "@/components";
import { NewDocumentSheet, type DocType } from "@/components/domain/bills/NewDocumentSheet";
import { StarterPackSheet } from "@/components/domain/bills/StarterPackSheet";
import { SITE_STACK_ROUTES } from "@/constants/routes";
import type { Bill } from "@/models";
import { BillRepository } from "@/repositories/BillRepository";
import { BillService } from "@/services/BillService";
import { BusinessDetailsService, MEASURE_DEFAULTS, type BillLabels } from "@/services/BusinessDetailsService";
import { useAppTheme } from "@/theme";
import type { ToneName } from "@/theme/theme";
import {
  billDue,
  billPaid,
  billPoints,
  billTotal,
  billTotals,
  deriveBillStatus,
  type BillDisplayStatus,
} from "@/utils/billMath";
import { formatBillMoney, formatDateLong, round2 } from "@/utils/formatters";
import { useFocusEffect } from "@react-navigation/native";
import { format } from "date-fns";
import React from "react";
import { StyleSheet, View } from "react-native";

type BillsNav = { navigate: (route: string, params?: object) => void };
export type BillRow = {
  bill: Bill;
  points: number;
  total: number;
  paid: number;
  due: number;
  status: BillDisplayStatus;
  /** quotations: id of the bill created from it */
  convertedToId: string | null;
};

export const TYPE_FILTERS = [
  { value: "all", label: "All" },
  { value: "quotation", label: "Quotations" },
  { value: "bill", label: "Bills" },
];

export const isQuotation = (r: BillRow): boolean => r.bill.docType === "quotation";

/** Row subtitle suffix and status pill, aware of quotations. */
export const rowStatus = (r: BillRow): { label: string; tone: ToneName } =>
  isQuotation(r) && r.convertedToId
    ? { label: "Converted", tone: "success" }
    : isQuotation(r) && r.status === "sent"
      ? { label: "Sent", tone: "primary" }
      : STATUS[r.status];

export const STATUS: Record<BillDisplayStatus, { label: string; tone: ToneName }> = {
  draft: { label: "Draft", tone: "neutral" },
  sent: { label: "Unpaid", tone: "primary" }, // bills only; quotations show "Sent" via rowStatus
  part_paid: { label: "Part paid", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
};

export const CAPTION_TONE = { neutral: "secondary", primary: "link", warning: "warning", success: "success", error: "error" } as const;

/** One bill row: card outlined by status, amount with the status word under it. Used by site Bills tab and All bills. */
export const BillRowItem: React.FC<{ row: BillRow; title: string; subtitle: string; onPress: () => void }> = ({
  row,
  title,
  subtitle,
  onPress,
}) => {
  const { theme } = useAppTheme();
  const s = rowStatus(row);
  const caption = row.status === "part_paid" && !isQuotation(row) ? `${formatBillMoney(row.due)} due` : s.label;
  return (
    <ListItem
      title={title}
      subtitle={subtitle}
      leading={<Avatar name={isQuotation(row) ? "Q" : "B"} />}
      accessibilityLabel={`${isQuotation(row) ? "Quotation" : "Bill"} ${title}, ${s.label}`}
      style={{
        borderWidth: 1.5,
        borderRadius: theme.radius.lg,
        borderColor: theme.tones[s.tone].border,
        overflow: "hidden",
      }}
      value={
        <View style={styles.value}>
          <AppText variant="body" weight="semibold">
            {formatBillMoney(row.total)}
          </AppText>
          <AppText variant="caption" tone={CAPTION_TONE[s.tone]}>
            {caption}
          </AppText>
        </View>
      }
      onPress={onPress}
    />
  );
};

// ponytail: one getFull + income query per bill; fine for tens of bills, upgrade to a joined query if lists grow.
export const loadBillRows = (bills: Bill[]): Promise<BillRow[]> =>
  Promise.all(
    bills.map(async (bill): Promise<BillRow> => {
      const full = await BillRepository.getFull(bill.id);
      const total = full ? billTotal(full.areas, full.items) : 0;
      const points = full ? billPoints(full.areas, full.items) : 0;
      const paid = billPaid(await BillRepository.listIncomeForBill(bill.id));
      const convertedToId = bill.docType === "quotation" ? await BillRepository.getConvertedBillId(bill.id) : null;
      return { bill, points, total, paid, due: billDue(total, paid), status: deriveBillStatus(bill.status, total, paid), convertedToId };
    }),
  );

export type PayableBill = { key: string; label: string; number: string };

// Sent bills of one site, oldest first, as payment targets; defaultBillId is the oldest one with a balance.
export const payableBillOptions = async (
  siteBills: Bill[],
): Promise<{ options: PayableBill[]; defaultBillId: string | null }> => {
  const sentRows = (await loadBillRows(siteBills.filter((b) => b.docType === "bill" && b.status !== "draft"))).sort(
    (a, b) => a.bill.billDate.localeCompare(b.bill.billDate) || a.bill.billNumber.localeCompare(b.bill.billNumber),
  );
  return {
    options: sentRows.map((r) => ({
      key: r.bill.id,
      number: r.bill.billNumber,
      label: r.due > 0 ? `${r.bill.billNumber} · ${formatBillMoney(r.due)} due` : r.bill.billNumber,
    })),
    defaultBillId: sentRows.find((r) => r.due > 0)?.bill.id ?? null,
  };
};

export const BillsSummary: React.FC<{ rows: BillRow[] }> = ({ rows }) => {
  const t = billTotals(rows);
  if (!t.any) return null;
  const over = t.balance < 0;
  return (
    <SummaryCard
      label={over ? "Extra received" : "Balance due"}
      value={formatBillMoney(Math.abs(t.balance))}
      tone={over || t.balance === 0 ? "success" : "warning"}
      stats={[
        { label: "Billed", value: formatBillMoney(t.billed) },
        { label: "Received", value: formatBillMoney(t.received) },
      ]}
    />
  );
};

// First time the user taps New bill, show the starter-pack sheet, then continue.
export const useStarterGate = (): { gate: (run: () => void) => Promise<void>; sheet: React.ReactElement } => {
  const [open, setOpen] = React.useState(false);
  const next = React.useRef<(() => void) | null>(null);
  const gate = async (run: () => void): Promise<void> => {
    if (await BusinessDetailsService.isStarterChosen()) return run();
    next.current = run;
    setOpen(true);
  };
  const sheet = (
    <StarterPackSheet
      visible={open}
      onClose={() => {
        setOpen(false);
        next.current = null;
      }}
      onDone={() => {
        const run = next.current;
        next.current = null;
        run?.();
      }}
    />
  );
  return { gate, sheet };
};

export const SiteBillsTab: React.FC<{ siteId: string; navigation: BillsNav }> = ({
  siteId,
  navigation,
}) => {
  const { theme } = useAppTheme();
  const [rows, setRows] = React.useState<BillRow[] | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [labels, setLabels] = React.useState<BillLabels>(MEASURE_DEFAULTS);
  const [typeFilter, setTypeFilter] = React.useState("all");

  const load = React.useCallback(async (): Promise<void> => {
    try {
      const loaded = await loadBillRows(await BillRepository.listBySite(siteId));
      setLabels(await BusinessDetailsService.getLabels());
      setRows(loaded);
      setFailed(false);
    } catch (error) {
      console.error(error);
      setFailed(true);
      showError("Could not load bills.");
    }
  }, [siteId]);

  useFocusEffect(
    React.useCallback(() => {
      load().catch(console.error);
    }, [load]),
  );

  if (failed && !rows) {
    return (
      <ErrorState
        title="Could not load bills"
        message="Check your connection and try again."
        onRetry={() => {
          setFailed(false);
          load().catch(console.error);
        }}
      />
    );
  }
  if (!rows) {
    return (
      <View>
        {[0, 1, 2].map((k) => (
          <SkeletonRow key={k} />
        ))}
      </View>
    );
  }
  if (rows.length === 0) {
    return (
      <EmptyState
        variant="no-data"
        iconName="statement"
        title="No bills yet"
        message="Tap New bill to make the first quotation or bill for this site."
      />
    );
  }

  return (
    <View>
      <View style={{ paddingHorizontal: theme.spacing.lg, rowGap: theme.spacing.md, paddingBottom: theme.spacing.md }}>
        <BillsSummary rows={rows} />
        {rows.some(isQuotation) ? (
          <SegmentedControl options={TYPE_FILTERS} value={typeFilter} onChange={setTypeFilter} />
        ) : null}
      </View>
      <View style={{ paddingHorizontal: theme.spacing.lg, rowGap: theme.spacing.sm }}>
        {rows
          .filter((r) => typeFilter === "all" || r.bill.docType === typeFilter)
          .map((r) => (
            <BillRowItem
              key={r.bill.id}
              row={r}
              title={`${r.bill.billNumber}${r.bill.title ? `  ${r.bill.title}` : ""}`}
              subtitle={`${formatDateLong(r.bill.billDate)}`}
              onPress={() => navigation.navigate(SITE_STACK_ROUTES.billDetail, { billId: r.bill.id })}
            />
          ))}
      </View>
    </View>
  );
};

export const NewBillFab: React.FC<{ siteId: string; navigation: BillsNav }> = ({
  siteId,
  navigation,
}) => {
  const { theme } = useAppTheme();
  const [creating, setCreating] = React.useState(false);
  const [typeOpen, setTypeOpen] = React.useState(false);
  const { gate, sheet } = useStarterGate();
  const create = async (docType: DocType): Promise<void> => {
    if (creating) return;
    setCreating(true);
    try {
      const bill = await BillService.createDraft({
        docType,
        siteId,
        billDate: format(new Date(), "yyyy-MM-dd"),
        title: "",
        notes: "",
      });
      setTypeOpen(false);
      navigation.navigate(SITE_STACK_ROUTES.billEditor, { billId: bill.id });
    } catch (error) {
      console.error(error);
      showError("Could not create bill.");
    } finally {
      setCreating(false);
    }
  };
  return (
    <>
      <FAB
        label="New bill"
        extended
        icon={<AppIcon name="add" size={22} color={theme.colors.onPrimary} />}
        style={creating ? { opacity: 0.5 } : undefined}
        onPress={() => {
          gate(() => setTypeOpen(true)).catch(console.error);
        }}
      />
      {sheet}
      <NewDocumentSheet
        visible={typeOpen}
        busy={creating}
        onClose={() => setTypeOpen(false)}
        onPick={(t) => void create(t).catch(console.error)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  value: { alignItems: "flex-end" },
});
