import { useSeason } from "@/hooks/useSeason";
import React from "react";
import { useUnistyles } from "react-native-unistyles";
import { EmblemGlyph } from "./_EmblemGlyph";

/**
 * The live season's emblem beside a tab title (Home: beside the greeting).
 *
 * @param props.size - edge of the square, points
 * @returns the emblem, or null when no season shows one
 */
export function SeasonEmblem({ size }: { size: number }) {
  const season = useSeason();
  const { rt } = useUnistyles();

  if (!season?.effects.emblem) {
    return null;
  }

  const { accent } = season.pack;

  return (
    <EmblemGlyph
      path={season.pack.emblem}
      size={size}
      color={rt.themeName === "dark" ? accent.dark : accent.light}
    />
  );
}
