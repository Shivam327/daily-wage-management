import { AppButton, AppModal, AppText, FormField } from "@/components";
import { useAppTheme } from "@/theme";
import React from "react";
import { View } from "react-native";

const WORD = "CLEAR";

// Deleting everything is irreversible, so the button stays off until the word is typed.
export const ClearDataModal: React.FC<{
  visible: boolean;
  onBackup: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ visible, onBackup, onConfirm, onCancel }) => {
  const { theme } = useAppTheme();
  const [typed, setTyped] = React.useState("");
  const cancel = (): void => {
    setTyped("");
    onCancel();
  };
  const confirm = (): void => {
    setTyped("");
    onConfirm();
  };
  return (
    <AppModal visible={visible} onRequestClose={cancel}>
      <View style={{ rowGap: theme.spacing.md }}>
        <AppText variant="subtitle" weight="semibold">
          Clear all data?
        </AppText>
        <AppText variant="body">
          This permanently deletes all workers, sites, attendance, income, expenses, payments and bills on this phone. It cannot be undone.
        </AppText>
        <AppButton title="Back up first" variant="secondary" onPress={onBackup} />
        <FormField
          label={`Type ${WORD} to confirm`}
          inputProps={{ value: typed, onChangeText: setTyped, autoCapitalize: "characters", autoCorrect: false }}
        />
        <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: theme.spacing.sm }}>
          <AppButton title="Cancel" variant="ghost" onPress={cancel} />
          <AppButton title="Clear all data" variant="danger" disabled={typed.trim() !== WORD} onPress={confirm} />
        </View>
      </View>
    </AppModal>
  );
};
