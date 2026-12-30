import { AppButton, AppModal, AppText, SheetScaffold, showError } from "@/components";
import { BillService } from "@/services/BillService";
import { useAppTheme } from "@/theme";
import React, { useState } from "react";
import { View } from "react-native";

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Fires only after a real choice (not on dismiss). */
  onDone?: () => void;
}

// First-run choice. Dismissing (X / back) does nothing, so it is offered again next time.
export const StarterPackSheet: React.FC<Props> = ({ visible, onClose, onDone }) => {
  const { theme } = useAppTheme();
  const [busy, setBusy] = useState(false);

  const choose = async (useStarter: boolean): Promise<void> => {
    setBusy(true);
    try {
      if (useStarter) await BillService.applyElectricalStarter();
      else await BillService.markStarterChosen();
      onDone?.();
      onClose();
    } catch (error) {
      console.error(error);
      showError("Could not save your choice.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold
        title="Start your bills"
        onClose={onClose}
        footer={
          <View style={{ padding: theme.spacing.lg, rowGap: theme.spacing.md }}>
            <AppButton
              title="Use electrical starter pack"
              size="lg"
              fullWidth
              disabled={busy}
              onPress={() => void choose(true)}
            />
            <AppButton
              title="Start empty"
              variant="secondary"
              size="lg"
              fullWidth
              disabled={busy}
              onPress={() => void choose(false)}
            />
          </View>
        }
      >
        <View style={{ rowGap: theme.spacing.sm, paddingHorizontal: theme.spacing.lg }}>
          <AppText variant="body">
            The electrical starter pack adds a ready list of common electrical items (fixtures and circuits) and area
            templates like Bedroom, Hall and Bathroom.
          </AppText>
          <AppText variant="body" tone="secondary">
            Working in another trade? Start empty and add your own items and templates. You can change or clear
            everything later from More &gt; Billing.
          </AppText>
        </View>
      </SheetScaffold>
    </AppModal>
  );
};
