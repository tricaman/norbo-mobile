import { isRtlLanguage } from "@/seasons/season.utils";
import { reloadAppAsync } from "expo";
import { I18nManager, Platform, Settings } from "react-native";
import { createMMKV } from "react-native-mmkv";

const storage = createMMKV({ id: "norbo-layout" });
const REQUESTED_KEY = "requestedDirection";

/**
 * The style key that means the physical left edge. React Native swaps `left`
 * and `right` in a mirrored layout, which is wrong for a coordinate that was
 * measured on screen.
 */
export const PHYSICAL_LEFT = I18nManager.isRTL ? "right" : "left";

/**
 * Sign for horizontal motion: transforms and gestures are never mirrored, so
 * "forward" has to be flipped by hand.
 */
export const FORWARD = I18nManager.isRTL ? -1 : 1;

/**
 * Mirrors the layout for the languages written right to left, and back.
 *
 * The native side reads the direction once, when the app starts, so a change
 * needs a reload. The direction last asked for is stored to never reload
 * twice in a row if the system does not honor it.
 */
export function syncLayoutDirection(language: string): void {
  const rtl = isRtlLanguage(language);
  const requested = rtl ? "rtl" : "ltr";

  if (rtl === I18nManager.isRTL) {
    storage.remove(REQUESTED_KEY);

    return;
  }

  if (Platform.OS === "ios") {
    // iOS aligns a text by the language of the app, not by the layout. Read
    // when the app opens, so it takes effect from the next launch.
    Settings.set({ AppleLanguages: [language] });
  }

  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);

  if (storage.getString(REQUESTED_KEY) === requested) {
    return;
  }

  storage.set(REQUESTED_KEY, requested);
  void reloadAppAsync("Layout direction changed");
}
