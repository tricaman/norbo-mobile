import { useSeason } from "@/hooks/useSeason";
import { driftPath } from "@/seasons/season.utils";
import type { ParticleLook } from "@/types/seasons.types";
import React, { useMemo, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

/** Distance from the top of the ornament to the bar's top edge, points. */
const EDGE = 14;

/** How far the ornament reaches down over the bar, points. */
const OVERLAP = 6;

/** Where pieces rest, as shares of the bar width, clear of the center. */
const BIT_XS = [0.07, 0.17, 0.3, 0.7, 0.83, 0.93] as const;

/** Piece size by shape, points; snow draws a drift instead. */
const BIT_SIZE: Record<Exclude<ParticleLook["shape"], "snow">, number> = {
  heart: 11,
  mimosa: 9,
  confetti: 9,
};

interface TabBarOrnamentProps {
  /** Half-width of the clear zone around the raised center button, points. */
  centerGap: number;
}

/**
 * The season resting on the tab bar's top edge: a snow drift, hearts,
 * mimosa or confetti, parting around the raised services button. Static,
 * never touchable, hidden from screen readers.
 *
 * @returns the ornament, or null when the season does not show one
 */
export function TabBarOrnament({ centerGap }: TabBarOrnamentProps) {
  const season = useSeason();
  const { rt } = useUnistyles();
  const [width, setWidth] = useState(0);

  const drifts = useMemo(() => {
    if (width === 0) {
      return null;
    }

    const cx = width / 2;

    return [
      driftPath(8, cx - centerGap, EDGE, 7),
      driftPath(cx + centerGap, width - 8, EDGE, 13),
    ];
  }, [width, centerGap]);

  if (!season?.effects.tabBar) {
    return null;
  }

  const dark = rt.themeName === "dark";
  const look = season.pack.particles;
  const shape = look.shape;
  const palette = dark ? look.colors.dark : look.colors.light;

  const onLayout = (event: LayoutChangeEvent): void => {
    setWidth(event.nativeEvent.layout.width);
  };

  return (
    <View
      style={styles.overlay}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={onLayout}
    >
      {width > 0 && (
        <Svg width={width} height={EDGE + OVERLAP}>
          {shape === "snow"
            ? drifts?.map((drift, i) => (
                <React.Fragment key={i}>
                  {/* On the cream bar white snow would vanish: a pale tint
                      outlined along its top only. */}
                  <Path d={drift.fill} fill={dark ? palette[1] : `${palette[1]}40`} />
                  {!dark && (
                    <Path
                      d={drift.top}
                      fill="none"
                      stroke={palette[0]}
                      strokeWidth={1}
                    />
                  )}
                </React.Fragment>
              ))
            : BIT_XS.map((x, i) => (
                <Bit
                  key={x}
                  shape={shape}
                  cx={x * width}
                  cy={EDGE - 5 - (i % 2) * 1.5}
                  rotate={i % 2 ? 30 : -25}
                  color={palette[i % palette.length]}
                  emblem={season.pack.emblem}
                />
              ))}
        </Svg>
      )}
    </View>
  );
}

/**
 * One piece resting on the bar.
 *
 * @returns the shape at its place
 */
function Bit({
  shape,
  cx,
  cy,
  rotate,
  color,
  emblem,
}: {
  shape: Exclude<ParticleLook["shape"], "snow">;
  cx: number;
  cy: number;
  rotate: number;
  color: string;
  emblem: string;
}) {
  const size = BIT_SIZE[shape];

  if (shape === "mimosa") {
    return <Circle cx={cx} cy={cy} r={size / 2} fill={color} />;
  }

  if (shape === "confetti") {
    return (
      <Rect
        x={cx - 2}
        y={cy - size / 2}
        width={4}
        height={size}
        rx={1}
        fill={color}
        transform={`rotate(${rotate} ${cx} ${cy})`}
      />
    );
  }

  return (
    <Path
      d={emblem}
      fill={color}
      transform={`translate(${cx} ${cy}) rotate(${rotate / 3}) scale(${size / 24}) translate(-12 -12)`}
    />
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: -EDGE,
    left: 0,
    right: 0,
    height: EDGE + OVERLAP,
  },
});
