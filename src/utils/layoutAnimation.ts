/**
 * LayoutAnimation utilities for smooth list transitions
 * Provides simple animations when items are added, removed, or reordered
 */
import { LayoutAnimation } from "react-native";

/**
 * Triggers a smooth layout animation for list changes
 * Call this BEFORE state updates that add, remove, or reorder items
 */
export function animateListChange() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

