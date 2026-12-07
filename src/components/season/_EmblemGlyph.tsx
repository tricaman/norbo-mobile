import React from "react";
import Svg, { Path } from "react-native-svg";

interface EmblemGlyphProps {
  /** 24x24 stroke path of the pack emblem. */
  path: string;
  size: number;
  color: string;
}

/**
 * A season emblem, decorative: hidden from screen readers.
 *
 * @returns the stroked glyph
 */
export function EmblemGlyph({ path, size, color }: EmblemGlyphProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
