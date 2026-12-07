import { useSeason } from "@/hooks/useSeason";
import {
  decoratesPet,
  makeParticles,
  particleAt,
  particleCount,
  type ParticleField,
} from "@/seasons/season.utils";
import type { ActiveSeason } from "@/types/seasons.types";
import {
  Canvas,
  Group,
  LinearGradient,
  Mask,
  Path,
  Rect,
  Skia,
  useClock,
  vec,
} from "@shopify/react-native-skia";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { useDerivedValue, useReducedMotion } from "react-native-reanimated";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

/** Height of the band behind a tab header, points. */
const BAND_HEIGHT = 220;

/** A 10x20 confetti strip centered in the 24x24 glyph box. */
const CONFETTI = "M7 2h10v20H7z";

interface SeasonParticlesProps {
  /**
   * `band`: a light fall behind a tab header, fading out before the content.
   * `hero`: across a living pet's photo; needs `pet`.
   */
  field: ParticleField;
  /** The pet whose photo the hero decorates; a deceased pet gets nothing. */
  pet?: { lifeStatus: string };
}

/**
 * The season's particles, behind the content and never touchable. Drawn
 * only while the screen is focused, so a screen left behind stops animating.
 *
 * @returns the particle layer, or null when the season does not show one
 */
export function SeasonParticles({ field, pet }: SeasonParticlesProps) {
  const season = useSeason();
  const [isFocused, setFocused] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);

      return () => setFocused(false);
    }, []),
  );

  const shown =
    season !== null &&
    (field === "band"
      ? season.effects.tabHeaders
      : season.effects.petHero && pet !== undefined && decoratesPet(pet));

  if (!shown || !isFocused) {
    return null;
  }

  return (
    <ParticleCanvas key={`${season.id}-${field}`} season={season} field={field} />
  );
}

/**
 * The particle canvas of a live season. One Skia path per palette color
 * (plus one for stroked snowflakes), rebuilt every frame on the UI thread.
 *
 * @returns the canvas, sized to its parent
 */
function ParticleCanvas({
  season,
  field,
}: {
  season: ActiveSeason;
  field: ParticleField;
}) {
  const { rt } = useUnistyles();
  const reduceMotion = useReducedMotion();
  const clock = useClock();
  const [box, setBox] = useState({ width: 0, height: 0 });
  const look = season.pack.particles;

  // Over a pet photo the bright (dark-theme) palette reads best in both themes.
  const bright = field === "hero" || rt.themeName === "dark";
  const palette = bright ? look.colors.dark : look.colors.light;

  const particles = useMemo(
    () =>
      makeParticles(
        look,
        particleCount(look, season.intensity, field),
        field === "band" ? 11 : 23,
      ),
    [look, season.intensity, field],
  );

  const shape = useMemo(
    () =>
      Skia.Path.MakeFromSVGString(
        look.shape === "confetti" ? CONFETTI : season.pack.emblem,
      ),
    [look.shape, season.pack.emblem],
  );

  const layers = useDerivedValue(() => {
    // Reduce Motion: the field holds still where it was laid out.
    const seconds = reduceMotion ? 0 : clock.value / 1000;

    const fills = [
      Skia.Path.Make(),
      Skia.Path.Make(),
      Skia.Path.Make(),
      Skia.Path.Make(),
    ];

    const strokes = Skia.Path.Make();

    for (const p of particles) {
      const at = particleAt(p, seconds, box.width, box.height, look.direction);

      const round =
        look.shape === "mimosa" || (look.shape === "snow" && !p.flake);

      if (round) {
        fills[p.color].addCircle(at.x, at.y, p.size / 2);
      } else if (shape) {
        const m = Skia.Matrix();

        m.translate(at.x, at.y);
        m.rotate(at.angle);
        m.scale(p.size / 24, p.size / 24);
        m.translate(-12, -12);
        (p.flake ? strokes : fills[p.color]).addPath(shape, m);
      }
    }

    return { fills, strokes };
  }, [particles, box, reduceMotion, shape, look]);

  const fill0 = useDerivedValue(() => layers.value.fills[0]);
  const fill1 = useDerivedValue(() => layers.value.fills[1]);
  const fill2 = useDerivedValue(() => layers.value.fills[2]);
  const fill3 = useDerivedValue(() => layers.value.fills[3]);
  const strokes = useDerivedValue(() => layers.value.strokes);

  /**
   * Measure the field. The pet hero shrinks on every scroll frame: keeping
   * the tallest box makes those layouts no-op updates; the hero clips the rest.
   *
   * @param event - the layout of the field
   */
  const onLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;

    setBox((prev) =>
      prev.width === width && prev.height >= height ? prev : { width, height },
    );
  };

  const drawn = (
    <Group>
      <Path path={fill0} color={palette[0]} opacity={0.85} />
      <Path path={fill1} color={palette[1] ?? palette[0]} opacity={0.85} />
      <Path path={fill2} color={palette[2] ?? palette[0]} opacity={0.85} />
      <Path path={fill3} color={palette[3] ?? palette[0]} opacity={0.85} />
      <Path
        path={strokes}
        color={palette[0]}
        style="stroke"
        strokeWidth={1.3}
        strokeCap="round"
        strokeJoin="round"
      />
    </Group>
  );

  return (
    <View
      style={field === "band" ? styles.band : styles.fill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={onLayout}
    >
      {box.width > 0 && (
        <Canvas style={styles.canvas}>
          {field === "band" ? (
            <Mask
              mode="luminance"
              mask={
                <Rect x={0} y={0} width={box.width} height={box.height}>
                  <LinearGradient
                    start={vec(0, 0)}
                    end={vec(0, box.height)}
                    colors={["white", "white", "black"]}
                    positions={[0, 0.4, 1]}
                  />
                </Rect>
              }
            >
              {drawn}
            </Mask>
          ) : (
            drawn
          )}
        </Canvas>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  band: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: BAND_HEIGHT,
  },
  canvas: {
    flex: 1,
  },
});
