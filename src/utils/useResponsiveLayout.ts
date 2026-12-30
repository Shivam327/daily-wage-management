import { useWindowDimensions } from "react-native";

export const useResponsiveLayout = () => {
  const { width, height } = useWindowDimensions();

  const isSmallPhone = width < 360;
  const isTablet = width >= 600;
  const contentWidth = isTablet ? Math.min(width, 800) : width;

  return { width, height, isSmallPhone, isTablet, contentWidth };
};


