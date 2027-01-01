import { AppButton, AppIcon, SelectSheet, showError, showSuccess } from "@/components";
import { payableBillOptions, type PayableBill } from "@/components/domain/bills/SiteBillsTab";
import { SiteExpenseModal } from "@/components/domain/sites/SiteExpenseModal";
import { SiteIncomeModal } from "@/components/domain/sites/SiteIncomeModal";
import { WorkerPaymentModal } from "@/components/domain/workers/WorkerPaymentModal";
import type { Site, Worker } from "@/models";
import { BillRepository, SiteExpenseRepository, SiteIncomeRepository, WorkerPaymentRepository } from "@/repositories";
import { useAppTheme } from "@/theme/ThemeProvider";
import React from "react";
import { View } from "react-native";

export type Flow = "income" | "expense" | "pay";
export interface HomeQuickAddHandle {
  start: (kind: Flow) => void; // deep link (widget): open a flow as if its button was tapped
}

interface Props {
  sites: Site[]; // active sites only
  workers: Worker[]; // active workers only
  onSaved: () => void;
}

// Three shortcuts that pick the site/worker first, then reuse the same sheets and creates as the detail screens.
export const HomeQuickAdd = React.forwardRef<HomeQuickAddHandle, Props>(({ sites, workers, onSaved }, ref) => {
  const { theme } = useAppTheme();
  const [flow, setFlow] = React.useState<Flow | null>(null);
  const [picking, setPicking] = React.useState(false);
  const [targetId, setTargetId] = React.useState<string | null>(null);
  const [bills, setBills] = React.useState<{ options: PayableBill[]; defaultBillId: string | null }>({
    options: [],
    defaultBillId: null,
  });

  const reset = (): void => {
    setFlow(null);
    setPicking(false);
    setTargetId(null);
  };

  const choose = async (kind: Flow, id: string): Promise<void> => {
    try {
      if (kind === "income") setBills(await payableBillOptions(await BillRepository.listBySite(id)));
      setTargetId(id);
      setPicking(false);
    } catch (error) {
      console.error(error);
      showError("Could not open this form.");
      reset();
    }
  };

  const start = (kind: Flow): void => {
    const items = kind === "pay" ? workers : sites;
    if (items.length === 0) {
      showError(kind === "pay" ? "Add a worker first." : "Add a site first.");
      return;
    }
    setFlow(kind);
    if (items.length === 1) void choose(kind, items[0].id);
    else setPicking(true);
  };

  React.useImperativeHandle(ref, () => ({ start }));

  const done = (message: string): void => {
    showSuccess(message);
    reset();
    onSaved();
  };
  const siteName = sites.find((s) => s.id === targetId)?.name ?? "site";
  const workerName = workers.find((w) => w.id === targetId)?.name ?? "worker";
  const nowIso = (): string => new Date().toISOString();

  const pickOptions = (flow === "pay" ? workers : sites).map((x) => ({ key: x.id, label: x.name }));

  return (
    <>
      <View style={{ flexDirection: "row", columnGap: theme.spacing.sm, marginTop: theme.spacing.md }}>
        {(
          [
            ["income", "Payment in", "income"],
            ["expense", "Add expense", "expense"],
            ["pay", "Pay worker", "money"],
          ] as const
        ).map(([kind, title, icon]) => (
          <View key={kind} style={{ flex: 1 }}>
            <AppButton
              title={title}
              variant="secondary"
              size="sm"
              fullWidth
              onPress={() => start(kind)}
              iconLeft={<AppIcon name={icon} size={16} color={theme.colors.primary} />}
            />
          </View>
        ))}
      </View>

      <SelectSheet
        visible={picking}
        title={flow === "pay" ? "Which worker?" : "Which site?"}
        options={pickOptions}
        value={null}
        onSelect={(id) => (id && flow ? void choose(flow, id) : reset())}
        // The sheet also calls onClose after onSelect, so this must not clear the flow.
        onClose={() => setPicking(false)}
      />

      <SiteIncomeModal
        visible={flow === "income" && targetId !== null && !picking}
        onClose={reset}
        billOptions={bills.options}
        defaultBillId={bills.defaultBillId}
        onSave={async (p) => {
          if (!targetId) return;
          try {
            const now = nowIso();
            const bill = bills.options.find((b) => b.key === p.billId)?.number;
            await SiteIncomeRepository.create({
              id: `site-income-${Date.now()}`,
              siteId: targetId,
              amount: p.amount,
              date: p.date,
              month: p.date.slice(0, 7),
              paymentMode: p.paymentMode,
              paymentType: p.paymentType,
              description: [bill && `Payment for ${bill}`, p.description].filter(Boolean).join(" · ") || null,
              billId: p.billId,
              createdAt: now,
              updatedAt: now,
            });
            done(`Payment added to ${siteName}.`);
          } catch (error) {
            console.error(error);
            showError("Could not add income.");
            throw error;
          }
        }}
      />

      <SiteExpenseModal
        visible={flow === "expense" && targetId !== null && !picking}
        onClose={reset}
        onSave={async (p) => {
          if (!targetId) return;
          try {
            const now = nowIso();
            await SiteExpenseRepository.create({
              id: `site-expense-${Date.now()}`,
              siteId: targetId,
              amount: p.amount,
              date: p.date,
              month: p.date.slice(0, 7),
              category: p.category,
              description: p.description || null,
              createdAt: now,
              updatedAt: now,
            });
            done(`Expense added to ${siteName}.`);
          } catch (error) {
            console.error(error);
            showError("Could not add expense.");
            throw error;
          }
        }}
      />

      <WorkerPaymentModal
        visible={flow === "pay" && targetId !== null && !picking}
        onClose={reset}
        sites={sites}
        onSave={async (p) => {
          if (!targetId) return;
          try {
            const now = nowIso();
            await WorkerPaymentRepository.create({
              id: `worker-payment-${Date.now()}`,
              workerId: targetId,
              siteId: p.siteId,
              amount: p.amount,
              date: p.date,
              month: p.date.slice(0, 7),
              paymentMode: p.paymentMode,
              paymentType: p.paymentType,
              description: p.description || null,
              createdAt: now,
              updatedAt: now,
            });
            done(`Payment added for ${workerName}.`);
          } catch (error) {
            console.error(error);
            showError("Could not add worker payment.");
            throw error;
          }
        }}
      />
    </>
  );
});
HomeQuickAdd.displayName = "HomeQuickAdd";
