import React from "react";
import { StyleSheet, View, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "@/theme/ThemeProvider";
import { AppText } from "@/components/ui/AppText";
import { AppIcon, AppIconName } from "@/components/ui/AppIcon";

type HeaderAction = {
  icon: AppIconName;
  onPress: () => void;
};

type Props = {
  title: string;
  subtitle?: string;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  leftIconName?: AppIconName;
  onLeftPress?: () => void;
  rightActions?: HeaderAction[];
};

export const AppHeader: React.FC<Props> = ({
  title,
  subtitle,
  leftElement,
  rightElement,
  leftIconName,
  onLeftPress,
  rightActions,
}) => {
  const { top } = useSafeAreaInsets();
  const { theme } = useAppTheme();

  const renderLeft = () => {
    if (leftElement) return leftElement;
    if (!leftIconName) return null;
    return (
      <TouchableOpacity
        onPress={onLeftPress}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <AppIcon name={leftIconName} />
      </TouchableOpacity>
    );
  };

  const renderRight = () => {
    if (rightElement) return rightElement;
    if (!rightActions || rightActions.length === 0) return null;

    return (
      <View style={styles.actionsRow}>
        {rightActions.map((action, index) => (
          <TouchableOpacity
            key={`${action.icon}-${index}`}
            onPress={action.onPress}
            style={styles.actionButton}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <AppIcon name={action.icon} />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: top + theme.spacing.sm,
          paddingHorizontal: theme.spacing.lg,
        },
      ]}>
      <View style={styles.row}>
        <View style={styles.side}>{renderLeft()}</View>
        <View style={styles.center}>
          <AppText variant="title" style={styles.title}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" tone="secondary" style={styles.subtitle}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        <View style={styles.sideRight}>{renderRight()}</View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "transparent",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  side: {
    width: 40,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  sideRight: {
    minWidth: 40,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  actionButton: {
    marginLeft: 8,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    textAlign: "center",
  },
  subtitle: {
    textAlign: "center",
  },
});
