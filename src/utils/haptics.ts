/**
 * Haptic feedback utilities for user interactions
 * Provides subtle tactile feedback for meaningful state changes
 */
import * as Haptics from "expo-haptics";

/**
 * Light haptic feedback for selections (e.g., tab switches, filter changes)
 */
export function hapticSelection() {
  Haptics.selectionAsync().catch(() => {
    // Silently fail if haptics are not available
  });
}

/**
 * Success haptic feedback for positive actions (e.g., save success, mark as received)
 */
export function hapticSuccess() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => {
      // Silently fail if haptics are not available
    }
  );
}

/**
 * Warning haptic feedback for potentially destructive actions (e.g., delete confirmations)
 */
export function hapticWarning() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
    () => {
      // Silently fail if haptics are not available
    }
  );
}

