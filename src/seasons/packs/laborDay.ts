import type { SeasonPack } from "../../types/seasons.types.ts";

/** Labor Day: falling confetti in norbo's palette, a sparkle emblem. */
export const LABOR_DAY: SeasonPack = {
  key: "labor-day",
  emblem:
    "M12 3l1.9 5.6 5.6 1.9-5.6 1.9L12 18l-1.9-5.6-5.6-1.9 5.6-1.9zM18.5 16v4M16.5 18h4",
  accent: { dark: "#E8A07F", light: "#A8553A" },
  particles: {
    shape: "confetti",
    direction: "fall",
    size: [7, 11],
    density: 0.8,
    colors: {
      dark: ["#9DB293", "#E6B863", "#E8A07F", "#9CAEBA"],
      light: ["#5B7553", "#D4A24C", "#B9663F", "#6B8595"],
    },
  },
};
