import { useSeason } from "@/hooks/useSeason";
import { decoratesPet } from "@/seasons/season.utils";
import React from "react";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { EmblemGlyph } from "./_EmblemGlyph";

/** Edge of the badge disc, points. */
const DISC = 28;

/**
 * The season's emblem on a living pet's photo, top corner. Never on a
 * deceased pet: the grief rule is checked here, from the pet itself.
 *
 * @param props.pet - the pet the card shows
 * @returns the badge, or null
 */
export function PetSeasonBadge({ pet }: { pet: { lifeStatus: string } }) {
  const season = useSeason();
  const { rt } = useUnistyles();

  if (!season?.effects.petCards || !decoratesPet(pet)) {
    return null;
  }

  const dark = rt.themeName === "dark";

  return (
    <View
      style={styles.disc}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <EmblemGlyph
        path={season.pack.emblem}
        size={16}
        color={dark ? season.pack.accent.dark : season.pack.accent.light}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  disc: {
    position: "absolute",
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    width: DISC,
    height: DISC,
    borderRadius: DISC / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.surface,
    opacity: 0.92,
  },
}));
