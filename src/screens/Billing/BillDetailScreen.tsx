import {
  AppScreen,
  AppText,
  BottomActionBar,
  ConfirmModal,
  ErrorState,
  ListItem,
  ScreenHeader,
  SectionHeader,
  showError,
  showSuccess,
  SiteIncomeModal,
  SkeletonCard,
  SkeletonRow,
  StatusPill,
  SummaryCard,
} from "@/components";
import { CollapsibleAreaHeader } from "@/components/domain/bills/CollapsibleAreaHeader";
import type { Site, SiteIncome } from "@/models";
import { BillRepository, SiteRepository } from "@/repositories";
import { BillService, type BillSummary } from "@/services/BillService";
import { shareBillPdf } from "@/services/BillPdfService";
import { useAppTheme } from "@/theme";
import type { BillDisplayStatus } from "@/utils/billMath";
import { areaAmountEach, lineAmount, romanNumeral } from "@/utils/billMath";
import { BusinessDetailsService, MEASURE_DEFAULTS, type BillLabels } from "@/services/BusinessDetailsService";
import { formatBillMoney, formatDateLong, round2 } from "@/utils/formatters";
import { buildBillMessage, openWhatsAppWithMessage } from "@/utils/whatsapp";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";

type Props = StackScreenProps<
  { BillDetail: { billId: string }; BillEditor: { billId: string } },
  "BillDetail"
>;

const STATUS_PILL: Record<BillDisplayStatus, { label: string; tone: "neutral" | "primary" | "warning" | "success" }> = {
  draft: { label: "Draft", tone: "neutral" },
  sent: { label: "Sent", tone: "primary" },
  part_paid: { label: "Part paid", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
};

export const BillDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { theme } = useAppTheme();
  const billId = route.params?.billId ?? "";
  const [summary, setSummary] = useState<BillSummary | null>(null);
  const [site, setSite] = useState<Site | null>(null);
  const [payments, setPayments] = useState<SiteIncome[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isPaymentVisible, setIsPaymentVisible] = useState(false);
  const [confirm, setConfirm] = useState<"send" | "delete" | "convert" | null>(null);
  const [linked, setLinked] = useState<{ id: string; number: string } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [labels, setLabels] = useState<BillLabels>(MEASURE_DEFAULTS);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const collapseInit = React.useRef(false);

  const loadRequestRef = React.useRef(0);
  const load = React.useCallback(async (): Promise<void> => {
    const requestId = ++loadRequestRef.current;
    try {
      const loaded = await BillService.getBillSummary(billId);
      const [loadedSite, income, loadedLabels] = await Promise.all([
        SiteRepository.getById(loaded.bill.siteId),
        BillRepository.listIncomeForBill(billId),
        BusinessDetailsService.getLabels(),
      ]);
      const linkId = loaded.convertedToId ?? loaded.bill.sourceId;
      const linkBill = linkId ? await BillRepository.getById(linkId) : null;
      if (requestId !== loadRequestRef.current) return;
      setLinked(linkBill ? { id: linkBill.id, number: linkBill.billNumber } : null);
      setSummary(loaded);
      // First load only: more than 2 areas start collapsed.
      if (!collapseInit.current) {
        collapseInit.current = true;
        if (loaded.areaTotals.length > 2) setCollapsed(new Set(loaded.areaTotals.map((r) => r.areaId)));
      }
      setSite(loadedSite);
      setPayments(income);
      setLabels(loadedLabels);
      setLoadFailed(false);
    } catch (error) {
      if (requestId !== loadRequestRef.current) return;
      console.error(error);
      setSummary(null);
      setLoadFailed(true);
    } finally {
      if (requestId === loadRequestRef.current) setIsLoading(false);
    }
  }, [billId]);

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [load]),
  );

  const handleShare = async (): Promise<void> => {
    setIsSharing(true);
    try {
      await shareBillPdf(billId);
    } catch (error) {
      console.error(error);
      showError("Could not create the PDF. Try again.");
    } finally {
      setIsSharing(false);
    }
  };

  const handleMarkSent = async (): Promise<void> => {
    setIsBusy(true);
    try {
      await BillService.markSent(billId);
      setConfirm(null);
      await load();
      showSuccess(`${docWord} marked as sent.`);
    } catch (error) {
      console.error(error);
      setConfirm(null);
      showError(error instanceof Error ? error.message : `Could not mark the ${docWord.toLowerCase()} as sent.`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleConvert = async (): Promise<void> => {
    setIsBusy(true);
    try {
      const newId = await BillService.convertQuotationToBill(billId);
      setConfirm(null);
      navigation.navigate("BillEditor", { billId: newId });
    } catch (error) {
      console.error(error);
      setConfirm(null);
      showError(error instanceof Error ? error.message : "Could not convert the quotation.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleDuplicate = async (): Promise<void> => {
    try {
      const newBill = await BillService.duplicateAsNewVersion(billId);
      navigation.replace("BillEditor", { billId: newBill.id });
    } catch (error) {
      console.error(error);
      showError("Could not duplicate the bill.");
    }
  };

  const handleDelete = async (): Promise<void> => {
    setIsBusy(true);
    try {
      await BillService.deleteBill(billId);
      setConfirm(null);
      navigation.goBack();
    } catch (error) {
      console.error(error);
      showError("Could not delete the bill.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleWhatsApp = async (): Promise<void> => {
    if (!summary || !site?.clientPhone) return;
    try {
      await openWhatsAppWithMessage({
        phone: site.clientPhone,
        message: buildBillMessage({
          billNumber: summary.bill.billNumber,
          docType: summary.bill.docType,
          siteName: site.name,
          total: summary.total,
          paid: summary.paid,
          due: summary.due,
          points: summary.points,
          feet: summary.feet,
          labels,
        }),
      });
    } catch (error) {
      console.error(error);
      showError(error instanceof Error ? error.message : "Could not open WhatsApp.");
    }
  };

  const handleSavePayment = async (payload: {
    amount: number;
    date: string;
    paymentMode: string | null;
    paymentType: string | null;
    description: string;
  }): Promise<void> => {
    try {
      const { overpaid } = await BillService.recordPayment({ ...payload, billId });
      await load();
      showSuccess("Payment recorded.");
      if (overpaid) showError("Payment is more than the balance due");
    } catch (error) {
      console.error(error);
      showError("Could not record payment.");
      throw error;
    }
  };

  const isDraft = summary?.bill.status === "draft";
  const isQuote = summary?.bill.docType === "quotation";
  const docWord = isQuote ? "Quotation" : "Bill";
  const edit = (): void => navigation.navigate("BillEditor", { billId });

  const header = (title: string, loaded = false): React.ReactElement => (
    <ScreenHeader
      title={title}
      onBack={() => navigation.goBack()}
      actions={
        loaded
          ? [{ icon: "export", accessibilityLabel: "Share PDF", onPress: () => void handleShare() }]
          : undefined
      }
      onOverflowPress={
        loaded && summary
          ? () =>
              Alert.alert(summary.bill.billNumber, undefined, [
                ...(isDraft ? [{ text: "Edit", onPress: edit }] : []),
                { text: "Duplicate as new version", onPress: () => void handleDuplicate() },
                ...(!isDraft && site?.clientPhone
                  ? [{ text: "Send on WhatsApp", onPress: () => void handleWhatsApp() }]
                  : []),
                ...(isDraft
                  ? [{ text: "Delete", style: "destructive" as const, onPress: () => setConfirm("delete") }]
                  : []),
                { text: "Cancel", style: "cancel" as const },
              ])
          : undefined
      }
    />
  );
  const padH = { paddingHorizontal: theme.spacing.lg };

  if (isLoading) {
    return (
      <AppScreen>
        {header("Bill")}
        <View style={[padH, { rowGap: theme.spacing.lg }]}>
          <SkeletonCard />
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </View>
      </AppScreen>
    );
  }
  if (!summary) {
    return (
      <AppScreen>
        {header("Bill")}
        {loadFailed ? (
          <ErrorState
            title="Could not load bill"
            message="Something went wrong while loading this bill."
            onRetry={() => {
              setIsLoading(true);
              load();
            }}
          />
        ) : (
          <ErrorState title="Bill not found" message="This bill no longer exists." />
        )}
      </AppScreen>
    );
  }

  const { bill, items, total, paid, due, status, points, feet, extraTotal, labour, areaTotals } = summary;
  const extras = items.filter((item) => item.kind === "extra");
  const overpaid = due < 0;
  const pill = STATUS_PILL[status];
  const converted = isQuote && !!summary.convertedToId;
  const openLinked = (): void => {
    if (linked) navigation.push("BillDetail", { billId: linked.id });
  };
  const listCard = {
    backgroundColor: theme.colors.surface1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
  };
  const card = (rows: React.ReactNode[]): React.ReactElement => (
    <View style={[styles.listCard, listCard]}>
      {rows.map((row, index) => (
        <View
          key={index}
          style={index < rows.length - 1 ? [styles.rowDivider, { borderBottomColor: theme.colors.border }] : undefined}
        >
          {row}
        </View>
      ))}
    </View>
  );

  return (
    <AppScreen>
      {header(bill.billNumber, true)}
      <ScrollView contentContainerStyle={[padH, { paddingBottom: theme.spacing.xl, rowGap: theme.spacing.lg }]}>
        <SummaryCard
          label={isQuote ? "Quotation total" : overpaid ? "Paid extra" : "Balance due"}
          value={formatBillMoney(isQuote ? total : Math.abs(due))}
          tone={isQuote ? "primary" : due > 0 ? "warning" : "success"}
          stats={[
            { label: labels.measure1Label, value: String(points) },
            { label: labels.measure2Label, value: String(feet) },
            ...(isQuote ? [] : [{ label: "Total", value: formatBillMoney(total) }]),
          ]}
        />
        <View style={{ rowGap: theme.spacing.xs }}>
          <View style={[styles.infoRow, { columnGap: theme.spacing.sm }]}>
            {isQuote ? <StatusPill label="Quotation" tone="primary" /> : null}
            <StatusPill label={converted ? "Converted" : pill.label} tone={converted ? "success" : pill.tone} />
            <AppText variant="caption" tone="secondary">
              {formatDateLong(bill.billDate)}
            </AppText>
          </View>
          <AppText weight="semibold">{site ? `${site.name} · ${site.clientName}` : "Site"}</AppText>
          {bill.title ? <AppText>{bill.title}</AppText> : null}
          {linked ? (
            <AppText variant="caption" tone="primary" onPress={openLinked}>
              {isQuote ? `Converted to ${linked.number}` : `From ${linked.number}`}
            </AppText>
          ) : null}
          {bill.notes ? (
            <AppText variant="caption" tone="secondary">
              {bill.notes}
            </AppText>
          ) : null}
        </View>
        {areaTotals.length >= 2 ? (
          <AppText
            variant="body"
            tone="primary"
            weight="semibold"
            accessibilityRole="button"
            style={{ alignSelf: "flex-end" }}
            onPress={() => setCollapsed(collapsed.size < areaTotals.length ? new Set(areaTotals.map((r) => r.areaId)) : new Set())}
          >
            {collapsed.size < areaTotals.length ? "Collapse all" : "Expand all"}
          </AppText>
        ) : null}
        {areaTotals.map((row, index) => {
          // Unfilled template lines (qty/feet 0) stay hidden, like the PDF.
          const areaItems = items.filter(
            (item) => item.areaId === row.areaId && item.kind !== "extra" && (item.kind === "foot" ? (item.feet ?? 0) > 0 : item.qty > 0),
          );
          const isCollapsed = collapsed.has(row.areaId);
          return (
            <View key={row.areaId}>
              <CollapsibleAreaHeader
                name={`${romanNumeral(index + 1)}. ${row.name}`}
                summary={`x ${row.repeatCount} · ${labels.measure1Label} ${row.pointsTotal} · ${labels.measure2Label} ${row.feetTotal} · ${formatBillMoney(row.amountTotal)}`}
                collapsed={isCollapsed}
                onToggle={() =>
                  setCollapsed((c) => {
                    const n = new Set(c);
                    if (!n.delete(row.areaId)) n.add(row.areaId);
                    return n;
                  })
                }
              />
              {isCollapsed ? null : card([
                ...areaItems.map((item) => (
                  <ListItem
                    title={item.name}
                    subtitle={`${item.kind === "foot" ? `${item.feet ?? 0} ${labels.measure2Unit}` : item.qty} × ${formatBillMoney(item.rate)}`}
                    value={formatBillMoney(lineAmount(item))}
                  />
                )),
                <ListItem
                  title={`Total ${labels.measure1Label}${row.repeatCount > 1 ? ` (${row.pointsEach} × ${row.repeatCount})` : ""}`}
                  subtitle={`${row.pointsTotal} ${labels.measure1Label}${row.feetTotal > 0 ? ` · ${row.feetTotal} ${labels.measure2Unit}` : ""}${row.repeatCount > 1 ? ` · ${formatBillMoney(areaAmountEach(items, row.areaId))} × ${row.repeatCount}` : ""}`}
                  value={formatBillMoney(row.amountTotal)}
                />,
              ])}
            </View>
          );
        })}
        {areaTotals.length > 0 ? (
          <View>
            <SectionHeader title={`${labels.measure1Label} summary`} />
            {card([
              ...areaTotals.map((row, index) => (
                <ListItem
                  title={`${romanNumeral(index + 1)}. ${row.name}`}
                  subtitle={row.repeatCount > 1 ? `${row.pointsEach} × ${row.repeatCount}` : undefined}
                  value={`${row.pointsTotal} · ${formatBillMoney(row.amountTotal)}`}
                />
              )),
              <ListItem title={`Total ${labels.measure1Label}`} value={String(points)} />,
              <ListItem title={`Total ${labels.measure2Label}`} value={`${feet} ${labels.measure2Unit}`} />,
            ])}
          </View>
        ) : null}
        {extras.length > 0 ? (
          <View>
            <SectionHeader title="Extra work" />
            {card(
              extras.map((item) => (
                <ListItem
                  title={item.name}
                  subtitle={item.noteText || undefined}
                  value={item.amount > 0 ? formatBillMoney(item.amount) : undefined}
                />
              )),
            )}
          </View>
        ) : null}
        <View>
          <SectionHeader title="Amount" />
          {card([
            <ListItem title="Labour total" value={formatBillMoney(labour)} />,
            ...(extraTotal > 0 ? [<ListItem title="Extra work" value={formatBillMoney(extraTotal)} />] : []),
            <ListItem title="Total" value={formatBillMoney(total)} />,
            ...(isQuote
              ? []
              : [
                  <ListItem title="Paid" value={formatBillMoney(paid)} />,
                  <ListItem title={overpaid ? "Paid extra" : "Balance due"} value={formatBillMoney(Math.abs(due))} />,
                ]),
          ])}
        </View>
        {isQuote ? null : (
        <View>
          <SectionHeader title="Payments" />
          {payments.length > 0 ? (
            card(
              payments.map((payment) => (
                <ListItem
                  title={formatDateLong(payment.date)}
                  subtitle={payment.paymentMode ?? undefined}
                  value={formatBillMoney(payment.amount)}
                />
              )),
            )
          ) : (
            <AppText variant="caption" tone="secondary">
              No payments yet
            </AppText>
          )}
        </View>
        )}
      </ScrollView>
      {isDraft ? (
        <BottomActionBar
          aboveTabBar
          primaryLabel="Mark as sent"
          onPrimaryPress={() => setConfirm("send")}
          secondaryLabel="Edit"
          onSecondaryPress={edit}
        />
      ) : (
        <BottomActionBar
          aboveTabBar
          primaryLabel={isQuote ? (converted ? (isSharing ? "Creating PDF..." : "Share PDF") : "Convert to bill") : "Record payment"}
          onPrimaryPress={() => (isQuote ? (converted ? void handleShare() : setConfirm("convert")) : setIsPaymentVisible(true))}
          secondaryLabel={converted ? undefined : isSharing ? "Creating PDF..." : "Share PDF"}
          onSecondaryPress={converted ? undefined : () => void handleShare()}
        />
      )}
      <SiteIncomeModal
        visible={isPaymentVisible}
        onClose={() => setIsPaymentVisible(false)}
        onSave={handleSavePayment}
      />
      <ConfirmModal
        visible={confirm === "send"}
        title="Mark as sent?"
        message="After sending, amounts are locked. Continue?"
        confirmLabel={isBusy ? "Sending..." : "Mark as sent"}
        cancelLabel="Cancel"
        onConfirm={() => void handleMarkSent()}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmModal
        visible={confirm === "convert"}
        title="Convert to bill?"
        message="A new draft bill will be created with the same lines and rates. This quotation will be marked as converted."
        confirmLabel={isBusy ? "Converting..." : "Convert to bill"}
        cancelLabel="Cancel"
        onConfirm={() => void handleConvert()}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmModal
        visible={confirm === "delete"}
        title={`Delete ${docWord.toLowerCase()}?`}
        message="This draft will be removed. This action cannot be undone."
        confirmLabel={isBusy ? "Deleting..." : "Delete"}
        cancelLabel="Cancel"
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirm(null)}
        variant="destructive"
      />
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  listCard: { borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth },
  infoRow: { flexDirection: "row", alignItems: "center" },
});
