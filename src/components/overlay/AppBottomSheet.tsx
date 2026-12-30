import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";
import { darkTheme } from "@/theme/theme";
import { BlurView } from "expo-blur";
import React, { PropsWithChildren } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = PropsWithChildren<{
  visible: boolean;
  onClose: () => void;
  title?: string;
  leftAction?: React.ReactNode;
  showHandle?: boolean;
  maxHeight?: number | string;
}>;

export const AppBottomSheet: React.FC<Props> = ({
  visible,
  onClose,
  title,
  leftAction,
  showHandle = true,
  maxHeight = "70%",
  children,
}) => {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const isDark = theme.colors.background === darkTheme.colors.background;

  const maxHeightValue =
    typeof maxHeight === "string"
      ? (screenHeight * parseFloat(maxHeight)) / 100
      : maxHeight;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        {/* Blurred backdrop */}
        <Pressable style={styles.blurPressable} onPress={onClose}>
          <BlurView
            intensity={45}
            tint={isDark ? "systemMaterialDark" : "systemMaterialLight"}
            style={styles.blurBackdrop}
          />
        </Pressable>

        {/* Bottom sheet container */}
        <View style={styles.bottomContainer} pointerEvents="box-none">
          <Pressable
            style={[
              styles.sheet,
              {
                maxHeight: maxHeightValue,
                minHeight: maxHeightValue,
                backgroundColor: theme.colors.cardBackground,
                borderTopLeftRadius: theme.radius.lg,
                borderTopRightRadius: theme.radius.lg,
                paddingBottom: Math.max(insets.bottom, theme.spacing.md),
              },
            ]}
            onPress={(e) => {
              e.stopPropagation();
            }}
          >
            {/* Drag handle */}
            {showHandle && (
              <View style={styles.handleBar}>
                <View
                  style={[
                    styles.handle,
                    { backgroundColor: theme.colors.border },
                  ]}
                />
              </View>
            )}

            {/* Header */}
            {(title || leftAction) && (
              <View
                style={[
                  styles.header,
                  { borderBottomColor: theme.colors.border },
                ]}
              >
                <View style={styles.headerLeft}>{leftAction}</View>
                {title && (
                  <AppText
                    variant="subtitle"
                    style={[styles.title, { color: theme.colors.textPrimary }]}
                  >
                    {title}
                  </AppText>
                )}
                <TouchableOpacity
                  onPress={onClose}
                  style={styles.closeButton}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <AppIcon
                    name="close"
                    size={24}
                    color={theme.colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            )}

            {/* Content */}

            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentContainer}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  blurPressable: {
    ...StyleSheet.absoluteFillObject,
  },
  blurBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  bottomContainer: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    width: "100%",
    overflow: "hidden",
  },
  handleBar: {
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 4,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    flex: 1,
    textAlign: "center",
    fontWeight: "600",
  },
  closeButton: {
    flex: 1,
    alignItems: "flex-end",
    padding: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 16,
  },
});
