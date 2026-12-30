import React, { PropsWithChildren } from "react";
import {
  ScrollViewProps,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "@/theme/ThemeProvider";

type Props = PropsWithChildren<{
  scroll?: boolean;
  refreshControl?: ScrollViewProps["refreshControl"];
}>;

export const AppScreen: React.FC<Props> = ({ children, scroll, refreshControl }) => {
  const { theme } = useAppTheme();
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={styles.content}>{children}</View>
  );

  return (
    <SafeAreaView
      // We let individual headers handle the top safe area inset so
      // the title can sit closer to the top. Here we only apply
      // safe area to the bottom/left/right edges.
      edges={["bottom", "left", "right"]}
      style={[styles.root, { backgroundColor: theme.colors.background }]}
    >
      {content}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});
