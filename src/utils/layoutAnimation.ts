/**
 * LayoutAnimation utilities for smooth list transitions
 * Provides simple animations when items are added, removed, or reordered
 */
import { LayoutAnimation, Platform, UIManager } from "react-native";

// Enable layout animations on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/**
 * Triggers a smooth layout animation for list changes
 * Call this BEFORE state updates that add, remove, or reorder items
 */
export function animateListChange() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

