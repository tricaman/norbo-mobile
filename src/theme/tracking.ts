import { I18nManager } from "react-native";

/**
 * Space between the letters of a text. None in a mirrored layout: Arabic and
 * Urdu letters join, and extra space pulls them apart.
 */
export function tracking(points: number): number {
  return I18nManager.isRTL ? 0 : points;
}
