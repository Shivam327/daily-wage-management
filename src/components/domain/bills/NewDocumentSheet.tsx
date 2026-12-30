import { AppModal, AppText, SheetScaffold } from "@/components";
import { useAppTheme } from "@/theme";
import React from "react";
import { Pressable, View } from "react-native";

export type DocType = "bill" | "quotation";

interface Props {
  visible: boolean;
  busy?: boolean;
  onClose: () => void;
  onPick: (docType: DocType) => void;
}

const CHOICES: { type: DocType; title: string; hint: string }[] = [
  { type: "quotation", title: "Quotation", hint: "Estimate before the work" },
  { type: "bill", title: "Bill", hint: "After the work" },
];

// One tap on a big button creates the document.
export const NewDocumentSheet: React.FC<Props> = ({ visible, busy, onClose, onPick }) => {
  const { theme } = useAppTheme();
  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold title="Create new" onClose={onClose}>
        <View style={{ rowGap: theme.spacing.md, paddingBottom: theme.spacing.lg }}>
          {CHOICES.map((c) => (
            <Pressable
              key={c.type}
              accessibilityRole="button"
              accessibilityLabel={`${c.title}, ${c.hint}`}
              disabled={busy}
              onPress={() => onPick(c.type)}
              style={{
                minHeight: 72,
                justifyContent: "center",
                paddingHorizontal: theme.spacing.lg,
                borderRadius: theme.radius.lg,
                borderWidth: 1,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface1,
                opacity: busy ? 0.5 : 1,
              }}
            >
              <AppText variant="title" weight="semibold">
                {c.title}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {c.hint}
              </AppText>
            </Pressable>
          ))}
        </View>
      </SheetScaffold>
    </AppModal>
  );
};
