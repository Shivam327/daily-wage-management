import {
  AppIcon,
  AppText,
  ChipGroup,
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
  { key: "all", label: "All" },
  { key: "quotation", label: "Quotations" },
  { key: "bill", label: "Bills" },
];

export const isQuotation = (r: BillRow): boolean => r.bill.docType === "quotation";

/** Row subtitle suffix and status pill, aware of quotations. */
export const rowStatus = (r: BillRow): { label: string; tone: ToneName } =>
  isQuotation(r) && r.convertedToId
    ? { label: "Converted", tone: "success" }
    : STATUS[r.status];

export const STATUS: Record<BillDisplayStatus, { label: string; tone: ToneName }> = {
  draft: { label: "Draft", tone: "neutral" },
  sent: { label: "Sent", tone: "primary" },
  part_paid: { label: "Part paid", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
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

// Drafts are not billed yet and quotations are not money owed, so the strip counts sent bills only.
export const billStripText = (rows: BillRow[]): string => {
  const sent = rows.filter((r) => r.status !== "draft" && !isQuotation(r));
  const billed = round2(sent.reduce((s, r) => s + r.total, 0));
  const received = round2(sent.reduce((s, r) => s + r.paid, 0));
  return `Billed ${formatBillMoney(billed)} · Received ${formatBillMoney(received)} · Due ${formatBillMoney(round2(billed - received))}`;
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

  const gap = { height: StyleSheet.hairlineWidth, backgroundColor: theme.colors.border };

  return (
    <View>
      <AppText
        variant="caption"
        tone="secondary"
        style={{ paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.sm }}
      >
        {billStripText(rows)}
      </AppText>
      {rows.some(isQuotation) ? (
        <ChipGroup
          options={TYPE_FILTERS}
          value={typeFilter}
          onChange={setTypeFilter}
          containerStyle={{ paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.sm }}
        />
      ) : null}
      {rows.filter((r) => typeFilter === "all" || r.bill.docType === typeFilter).map((r, index) => {
        const s = rowStatus(r);
        return (
          <React.Fragment key={r.bill.id}>
            {index > 0 ? <View style={gap} /> : null}
            <ListItem
              title={`${r.bill.billNumber}${r.bill.title ? `  ${r.bill.title}` : ""}`}
              subtitle={`${isQuotation(r) ? "Quotation · " : ""}${formatDateLong(r.bill.billDate)} · ${r.points} ${labels.measure1Label}`}
              status={{ label: s.label, tone: s.tone }}
              value={
                <View style={styles.value}>
                  <AppText variant="body" weight="semibold">
                    {formatBillMoney(r.total)}
                  </AppText>
                  {r.status === "part_paid" && !isQuotation(r) ? (
                    <AppText variant="caption" tone="warning">
                      {`${formatBillMoney(r.due)} due`}
                    </AppText>
                  ) : null}
                </View>
              }
              onPress={() => navigation.navigate(SITE_STACK_ROUTES.billDetail, { billId: r.bill.id })}
            />
          </React.Fragment>
        );
      })}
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
