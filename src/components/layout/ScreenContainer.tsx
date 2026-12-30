import React, { PropsWithChildren } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { useAppTheme } from "@/theme/ThemeProvider";

type Props = PropsWithChildren<{
  scroll?: boolean;
}>;

export const ScreenContainer: React.FC<Props> = ({ scroll, children }) => {
  const { theme } = useAppTheme();
  if (scroll) {
    return (
      <AppScreen>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { padding: theme.spacing.lg },
          ]}
        >
          {children}
        </ScrollView>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <View style={[styles.content, { padding: theme.spacing.lg }]}>
        {children}
      </View>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
  },
});
