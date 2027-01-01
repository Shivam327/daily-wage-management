import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme";
import React from "react";
import { Pressable, View } from "react-native";
import { AppModal } from "./AppModal";
import { SheetScaffold } from "./SheetScaffold";

export type ActionOption = { label: string; hint?: string; destructive?: boolean; onPress: () => void };

// Replaces native Alert menus: on Android those list buttons backwards, hide Cancel and ignore outside taps.
export const ActionSheet: React.FC<{
  visible: boolean;
  title: string;
  options: ActionOption[];
  onClose: () => void;
}> = ({ visible, title, options, onClose }) => {
  const { theme } = useAppTheme();
  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold title={title} onClose={onClose}>
        <View style={{ rowGap: theme.spacing.md, paddingBottom: theme.spacing.lg }}>
          {options.map((o) => (
            <Pressable
              key={o.label}
              accessibilityRole="button"
              accessibilityLabel={o.hint ? `${o.label}, ${o.hint}` : o.label}
              onPress={() => {
                onClose();
                o.onPress();
              }}
              style={{
                minHeight: 64,
                justifyContent: "center",
                paddingHorizontal: theme.spacing.lg,
                borderRadius: theme.radius.lg,
                borderWidth: 1,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface1,
              }}
            >
              <AppText variant="body" weight="semibold" tone={o.destructive ? "error" : "primary"}>
                {o.label}
              </AppText>
              {o.hint ? (
                <AppText variant="caption" tone="secondary">
                  {o.hint}
                </AppText>
              ) : null}
            </Pressable>
          ))}
        </View>
      </SheetScaffold>
    </AppModal>
  );
};
