import React from "react";
import { Animated, DimensionValue, StyleProp, View, ViewStyle } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = "100%",
  height = 16,
  radius,
  style,
}) => {
  const { theme } = useAppTheme();
  const pulse = React.useRef(new Animated.Value(0.5)).current;
  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width,
          height,
          borderRadius: radius ?? theme.radius.sm,
          backgroundColor: theme.colors.surface2,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
};

export const SkeletonRow: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={[
        { flexDirection: "row", alignItems: "center", gap: theme.spacing.md, paddingVertical: theme.spacing.sm },
        style,
      ]}
    >
      <Skeleton width={40} height={40} radius={theme.radius.pill} />
      <View style={{ flex: 1, gap: theme.spacing.sm }}>
        <Skeleton width="60%" height={16} />
        <Skeleton width="35%" height={12} />
      </View>
    </View>
  );
};

export const SkeletonCard: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={[
        theme.elevation.sm,
        {
          backgroundColor: theme.colors.surface1,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
          gap: theme.spacing.sm,
        },
        style,
      ]}
    >
      <Skeleton width="40%" height={12} />
      <Skeleton width="70%" height={28} />
      <Skeleton width="50%" height={12} />
    </View>
  );
};
