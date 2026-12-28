import { NorboPressable } from "@/components/CustomPressable";
import { IconSymbol } from "@/components/ui/IconSymbol";
import { useSeason } from "@/hooks/useSeason";
import { isRtlLanguage } from "@/seasons/season.utils";
import { useSeasonsStore } from "@/stores/seasons.store";
import React from "react";
import { useTranslation } from "react-i18next";
import { I18nManager, Text, View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { EmblemGlyph } from "./_EmblemGlyph";

/** Edge of the emblem tile, points. */
const TILE = 40;

/** Edge of the close button's touch area, points. */
const CLOSE = 44;

/**
 * The season's greeting on Home, written in the admin panel and served in
 * the user's language. It lays itself out right to left for Arabic and
 * Urdu, since the app does not mirror its layout. Closing it hides it for
 * good for this theme on this device.
 *
 * @returns the card, or null when there is nothing to greet with
 */
export function SeasonGreeting() {
  const { t } = useTranslation();
  const { theme, rt } = useUnistyles();
  const season = useSeason();
  const dismissed = useSeasonsStore((s) => s.dismissed);
  const dismiss = useSeasonsStore((s) => s.dismissGreeting);

  if (
    !season?.effects.greeting ||
    !season.greeting ||
    dismissed.includes(season.id)
  ) {
    return null;
  }

  const accent =
    rt.themeName === "dark" ? season.pack.accent.dark : season.pack.accent.light;
  const rtl = isRtlLanguage(season.greeting.language);
  // React Native already mirrors rows and text alignment in a mirrored app.
  const flip = rtl !== I18nManager.isRTL;

  return (
    <View style={styles.wrap}>
      <View style={styles.card(accent, flip)}>
        <View style={styles.tile(accent)}>
          <EmblemGlyph path={season.pack.emblem} size={22} color={accent} />
        </View>
        <View style={styles.texts}>
          <Text style={styles.title(rtl, flip)} numberOfLines={1}>
            {season.greeting.title}
          </Text>
          <Text style={styles.body(rtl, flip)} numberOfLines={2}>
            {season.greeting.body}
          </Text>
        </View>
        <NorboPressable
          onPress={() => dismiss(season.id)}
          haptic="light"
          scale="row"
          accessibilityRole="button"
          accessibilityLabel={t("season.closeGreeting")}
        >
          <View style={styles.close}>
            <IconSymbol
              name="xmark"
              size={14}
              tintColor={theme.colors.textTertiary}
            />
          </View>
        </NorboPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  wrap: {
    paddingHorizontal: theme.spacing["3xl"],
    paddingBottom: theme.spacing.lg,
  },
  card: (accent: string, flip: boolean) => ({
    flexDirection: flip ? "row-reverse" : "row",
    alignItems: "center",
    gap: theme.spacing.md,
    paddingStart: flip ? theme.spacing.xs : theme.spacing.md,
    paddingEnd: flip ? theme.spacing.md : theme.spacing.xs,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    // 8-digit hex: the accent at 30% opacity.
    borderColor: `${accent}4D`,
    backgroundColor: theme.colors.surface,
  }),
  tile: (accent: string) => ({
    width: TILE,
    height: TILE,
    borderRadius: theme.radius.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: `${accent}26`,
  }),
  texts: {
    flex: 1,
    gap: 2,
  },
  title: (rtl: boolean, flip: boolean) => ({
    ...theme.typography.subhead,
    color: theme.colors.textPrimary,
    textAlign: flip ? "right" : "left",
    writingDirection: rtl ? "rtl" : "ltr",
  }),
  body: (rtl: boolean, flip: boolean) => ({
    ...theme.typography.footnote,
    color: theme.colors.textSecondary,
    textAlign: flip ? "right" : "left",
    writingDirection: rtl ? "rtl" : "ltr",
  }),
  close: {
    width: CLOSE,
    height: CLOSE,
    alignItems: "center",
    justifyContent: "center",
  },
}));
