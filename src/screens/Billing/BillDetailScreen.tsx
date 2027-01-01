import {
  ActionSheet,
  AppIcon,
  AppScreen,
  AppText,
  Avatar,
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
  SummaryCard,
} from "@/components";
import { CAPTION_TONE } from "@/components/domain/bills/SiteBillsTab";
import { RowIcon } from "@/screens/Settings/RowGroup";
import type { ToneName } from "@/theme/theme";
import type { Site, SiteIncome } from "@/models";
import { BillRepository, SiteRepository } from "@/repositories";
import { BillService, type BillSummary } from "@/services/BillService";
import type { DeliverMode } from "@/services/FileSaveService";
import { deliverBillPdf } from "@/services/BillPdfService";
import { useAppTheme } from "@/theme";
import type { BillDisplayStatus } from "@/utils/billMath";
import { lineAmount, romanNumeral } from "@/utils/billMath";
import { BusinessDetailsService, MEASURE_DEFAULTS, type BillLabels } from "@/services/BusinessDetailsService";
import { formatBillMoney, formatDateLong, round2 } from "@/utils/formatters";
import { buildBillMessage, openWhatsAppWithMessage } from "@/utils/whatsapp";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

type Props = StackScreenProps<
  { BillDetail: { billId: string }; BillEditor: { billId: string } },
  "BillDetail"
>;

const STATUS_PILL: Record<BillDisplayStatus, { label: string; tone: "neutral" | "primary" | "warning" | "success" }> = {
  draft: { label: "Draft", tone: "neutral" },
  sent: { label: "Unpaid", tone: "primary" },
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
  const [shareMenu, setShareMenu] = useState(false);
  const [isPaymentVisible, setIsPaymentVisible] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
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

  const handleShare = async (mode: DeliverMode): Promise<void> => {
    setIsSharing(true);
    try {
      const folder = await deliverBillPdf(billId, mode);
      if (folder) showSuccess(`Saved to ${folder}.`);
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
          ? [{ icon: "export", accessibilityLabel: "Share PDF", onPress: () => setShareMenu(true) }]
          : undefined
      }
      onOverflowPress={
        loaded && summary
          ? () => setMenuOpen(true)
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
  const outlined = (tone: ToneName) => ({
    borderWidth: 1.5,
    borderRadius: theme.radius.lg,
    borderColor: theme.tones[tone].border,
    overflow: "hidden" as const,
    backgroundColor: theme.colors.surface1,
  });
  const divider = { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.border };
  const statusLabel = converted ? "Converted" : isQuote && status === "sent" ? "Sent" : pill.label;
  const statusTone: ToneName = converted ? "success" : pill.tone;
  const allCollapsed = collapsed.size >= areaTotals.length;

  return (
    <AppScreen>
      {header(bill.billNumber, true)}
      <ScrollView contentContainerStyle={[padH, { paddingBottom: theme.spacing.xl, rowGap: theme.spacing.md }]}>
        <SummaryCard
          label={isQuote ? "Quotation total" : overpaid ? "Paid extra" : "Balance due"}
          value={formatBillMoney(isQuote ? total : Math.abs(due))}
          tone={isQuote ? "primary" : due > 0 ? "warning" : "success"}
          stats={[
            ...(points > 0 || feet === 0 ? [{ label: labels.measure1Label, value: String(points) }] : []),
            ...(feet > 0 ? [{ label: labels.measure2Label, value: String(feet) }] : []),
            ...(isQuote ? [] : [{ label: "Total", value: formatBillMoney(total) }]),
          ]}
        />
        <View style={outlined(statusTone)}>
          <ListItem
            leading={<Avatar name={isQuote ? "Q" : "B"} />}
            title={bill.title || site?.name || "Site"}
            subtitle={[bill.title ? site?.name : null, site?.clientName, formatDateLong(bill.billDate)].filter(Boolean).join(" · ")}
            accessibilityLabel={`${docWord} ${bill.billNumber}, ${statusLabel}`}
            value={
              <AppText variant="caption" weight="semibold" tone={CAPTION_TONE[statusTone]}>
                {statusLabel}
              </AppText>
            }
          />
          {linked ? (
            <View style={divider}>
              <ListItem
                leading={<RowIcon name="bill" />}
                title={isQuote ? `Converted to ${linked.number}` : `From ${linked.number}`}
                chevron
                onPress={openLinked}
              />
            </View>
          ) : null}
          {bill.notes ? (
            <View style={divider}>
              <ListItem leading={<RowIcon name="info" />} title={bill.notes} />
            </View>
          ) : null}
        </View>
        {areaTotals.length > 0 ? (
          <SectionHeader
            title="Work"
            actionLabel={areaTotals.length >= 2 ? (allCollapsed ? "Expand all" : "Collapse all") : undefined}
            onActionPress={
              areaTotals.length >= 2
                ? () => setCollapsed(allCollapsed ? new Set() : new Set(areaTotals.map((r) => r.areaId)))
                : undefined
            }
            style={{ marginBottom: -theme.spacing.sm }}
          />
        ) : null}
        {areaTotals.map((row, index) => {
          // Unfilled template lines (qty/feet 0) stay hidden, like the PDF.
          const areaItems = items.filter(
            (item) => item.areaId === row.areaId && item.kind !== "extra" && (item.kind === "foot" ? (item.feet ?? 0) > 0 : item.qty > 0),
          );
          const isCollapsed = collapsed.has(row.areaId);
          return (
            <View key={row.areaId} style={outlined("neutral")}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${romanNumeral(index + 1)}. ${row.name}, ${isCollapsed ? "collapsed" : "expanded"}`}
                onPress={() =>
                  setCollapsed((c) => {
                    const n = new Set(c);
                    if (!n.delete(row.areaId)) n.add(row.areaId);
                    return n;
                  })
                }
                style={[styles.areaHeader, { padding: theme.spacing.md, columnGap: theme.spacing.sm }]}
              >
                <View style={{ transform: [{ rotate: isCollapsed ? "0deg" : "90deg" }] }}>
                  <AppIcon name="forward" size={16} color={theme.colors.textSecondary} />
                </View>
                <View style={styles.areaTitle}>
                  <AppText variant="body" weight="semibold" numberOfLines={1}>
                    {`${romanNumeral(index + 1)}. ${row.name}`}
                  </AppText>
                  <AppText variant="caption" tone="secondary" numberOfLines={1}>
                    {[
                      row.repeatCount > 1 ? `x${row.repeatCount}` : null,
                      `${row.pointsTotal} ${labels.measure1Label}`,
                      row.feetTotal > 0 ? `${row.feetTotal} ${labels.measure2Unit}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </AppText>
                </View>
                <AppText variant="body" weight="semibold">
                  {formatBillMoney(row.amountTotal)}
                </AppText>
              </Pressable>
              {isCollapsed
                ? null
                : areaItems.map((item) => (
                    <View key={item.id} style={divider}>
                      <ListItem
                        title={item.name}
                        subtitle={`${item.kind === "foot" ? `${item.feet ?? 0} ${labels.measure2Unit}` : item.qty} × ${formatBillMoney(item.rate)}`}
                        value={formatBillMoney(lineAmount(item))}
                      />
                    </View>
                  ))}
            </View>
          );
        })}
        {extras.length > 0 ? (
          <View style={{ rowGap: theme.spacing.xs }}>
            <SectionHeader title="Extra work" />
            <View style={outlined("neutral")}>
              {extras.map((item, index) => (
                <View key={item.id} style={index > 0 ? divider : undefined}>
                  <ListItem
                    title={item.name}
                    subtitle={item.noteText || undefined}
                    value={item.amount > 0 ? formatBillMoney(item.amount) : undefined}
                  />
                </View>
              ))}
            </View>
          </View>
        ) : null}
        <View style={{ rowGap: theme.spacing.xs }}>
          <SectionHeader title="Amount" />
          <View style={outlined(isQuote ? "neutral" : due > 0 ? "warning" : "success")}>
            <ListItem title="Labour total" value={formatBillMoney(labour)} />
            {extraTotal > 0 ? (
              <View style={divider}>
                <ListItem title="Extra work" value={formatBillMoney(extraTotal)} />
              </View>
            ) : null}
            <View style={divider}>
              <ListItem title="Total" value={formatBillMoney(total)} />
            </View>
            {isQuote ? null : (
              <>
                <View style={divider}>
                  <ListItem title="Paid" value={formatBillMoney(paid)} valueTone="success" />
                </View>
                <View style={divider}>
                  <ListItem
                    title={overpaid ? "Paid extra" : "Balance due"}
                    value={formatBillMoney(Math.abs(due))}
                    valueTone={due > 0 ? "warning" : "success"}
                  />
                </View>
              </>
            )}
          </View>
        </View>
        {isQuote ? null : (
          <View style={{ rowGap: theme.spacing.xs }}>
            <SectionHeader title="Payments" />
            {payments.length > 0 ? (
              <View style={{ rowGap: theme.spacing.sm }}>
                {payments.map((payment) => (
                  <View key={payment.id} style={outlined("success")}>
                    <ListItem
                      leading={<RowIcon name="income" tone="success" />}
                      title={formatDateLong(payment.date)}
                      subtitle={payment.paymentMode ?? undefined}
                      value={formatBillMoney(payment.amount)}
                      valueTone="success"
                    />
                  </View>
                ))}
              </View>
            ) : (
              <View style={outlined("neutral")}>
                <ListItem title="No payments yet" subtitle="Tap Record payment below when money comes in." />
              </View>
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
          onPrimaryPress={() => (isQuote ? (converted ? setShareMenu(true) : setConfirm("convert")) : setIsPaymentVisible(true))}
          secondaryLabel={converted ? undefined : isSharing ? "Creating PDF..." : "Share PDF"}
          onSecondaryPress={converted ? undefined : () => setShareMenu(true)}
        />
      )}
      <SiteIncomeModal
        visible={isPaymentVisible}
        onClose={() => setIsPaymentVisible(false)}
        onSave={handleSavePayment}
      />
      <ActionSheet
        visible={shareMenu}
        title={`Share ${docWord.toLowerCase()} PDF`}
        onClose={() => setShareMenu(false)}
        options={[
          { label: "Share", hint: "Send it from another app", onPress: () => void handleShare("share") },
          { label: "Save to device", hint: "Keep a copy in a folder you choose", onPress: () => void handleShare("save") },
        ]}
      />
      <ActionSheet
        visible={menuOpen}
        title={summary?.bill.billNumber ?? docWord}
        onClose={() => setMenuOpen(false)}
        options={[
          ...(isDraft || !isQuote ? [{ label: "Edit", hint: "Change the work and amounts", onPress: edit }] : []),
          { label: "Duplicate as new version", hint: `Copy this ${docWord.toLowerCase()} into a new draft`, onPress: () => void handleDuplicate() },
          ...(!isDraft && site?.clientPhone
            ? [{ label: "Send on WhatsApp", hint: "Message the client", onPress: () => void handleWhatsApp() }]
            : []),
          ...(isDraft ? [{ label: "Delete", hint: "Remove this draft for good", destructive: true, onPress: () => setConfirm("delete") }] : []),
        ]}
      />
      <ConfirmModal
        visible={confirm === "send"}
        title="Mark as sent?"
        message={isQuote ? "After sending, amounts are locked. Continue?" : "You can still add work later. Payments stay on this bill."}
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
  areaHeader: { flexDirection: "row", alignItems: "center" },
  areaTitle: { flex: 1 },
});
