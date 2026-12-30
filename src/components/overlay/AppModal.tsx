import React, { PropsWithChildren } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "@/theme/ThemeProvider";
import { darkTheme } from "@/theme/theme";

type Props = PropsWithChildren<{
  visible: boolean;
  onRequestClose: () => void;
  animationType?: "none" | "slide" | "fade";
  variant?: "center" | "bottom";
}>;

export const AppModal: React.FC<Props> = ({
  visible,
  onRequestClose,
  animationType = "fade",
  variant = "center",
  children,
}) => {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const isDark = theme.colors.background === darkTheme.colors.background;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={animationType}
      onRequestClose={onRequestClose}
    >
      <View style={styles.root}>
        {/* Blurred backdrop */}
        <Pressable style={styles.blurPressable} onPress={onRequestClose}>
          {/* Android renders no blur, so the scrim must be a real dim layer or the tab bar shows through */}
          <View
            style={[
              styles.blurBackdrop,
              { backgroundColor: theme.colors.primaryDeep, opacity: isDark ? 0.6 : 0.4 },
            ]}
          />
          {Platform.OS === "ios" ? (
            <BlurView
              intensity={30}
              tint={isDark ? "systemMaterialDark" : "systemMaterialLight"}
              style={styles.blurBackdrop}
            />
          ) : null}
        </Pressable>

        {/* Modal content */}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardAvoiding}
        >
          <View
            style={[
              styles.contentWrapper,
              variant === "bottom" ? styles.bottom : styles.center,
            ]}
            pointerEvents="box-none"
          >
            <Pressable
              style={[
                styles.card,
                theme.elevation.lg,
                variant === "bottom" && styles.cardBottom,
                variant === "bottom" && { paddingBottom: insets.bottom },
                { backgroundColor: theme.colors.surface1 },
              ]}
              onPress={(e) => {
                e.stopPropagation();
              }}
            >
              {variant === "bottom" ? (
                <View style={styles.handleWrap}>
                  <View
                    style={[
                      styles.handle,
                      {
                        backgroundColor: theme.colors.border,
                      },
                    ]}
                  />
                </View>
              ) : null}
              {children}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  blurPressable: {
    ...StyleSheet.absoluteFill,
  },
  blurBackdrop: {
    ...StyleSheet.absoluteFill,
  },
  contentWrapper: {
    flex: 1,
    padding: 16,
  },
  keyboardAvoiding: {
    flex: 1,
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  bottom: {
    justifyContent: "flex-end",
    padding: 0,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    width: "90%",
    maxWidth: 500,
    minWidth: 320,
    alignSelf: "center",
    maxHeight: "90%",
  },
  cardBottom: {
    borderRadius: 0,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 0,
    width: "100%",
    overflow: "hidden",
  },
  handleWrap: {
    width: "100%",
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 4,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
});
