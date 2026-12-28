import { tracking } from "@/theme/tracking";
import React from "react";
import { Text, View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

interface PageTitleProps {
  title: string;
  subtitle?: string;
  /** Optional decoration beside the title (the season's emblem on Home). */
  titleAccessory?: React.ReactNode;
  /** Optional right-side action (e.g. add button). */
  right?: React.ReactNode;
}

/**
 * PageTitle — unified title/subtitle header for tab screens.
 *
 * Standardizes the title1 + footnote pattern used across expenses,
 * reminders, and home greeting. Optional right slot for actions.
 */
export function PageTitle({
  title,
  subtitle,
  titleAccessory,
  right,
}: PageTitleProps) {
  const { theme } = useUnistyles();

  return (
    <View style={styles.container}>
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, { color: theme.colors.textPrimary }]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {titleAccessory}
        </View>
        {subtitle && (
          <Text
            style={[styles.subtitle, { color: theme.colors.textSecondary }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.spacing["3xl"],
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  title: {
    flexShrink: 1,
    ...theme.typography.title1,
    letterSpacing: tracking(2),
  },
  subtitle: {
    ...theme.typography.footnote,
  },
}));
