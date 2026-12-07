import type { SeasonPack } from "../../types/seasons.types.ts";

/** Christmas: falling snow, a snowflake emblem in frost blue. */
export const CHRISTMAS: SeasonPack = {
  key: "christmas",
  emblem:
    "M12 2v20M3.34 7l17.32 10M3.34 17L20.66 7M9.6 2.6L12 5l2.4-2.4M9.6 21.4L12 19l2.4 2.4M21.34 9.38L18.06 8.5l.88-3.28M5.06 18.78l.88-3.28-3.28-.88M18.94 18.78l-.88-3.28 3.28-.88M2.66 9.38l3.28-.88-.88-3.28",
  accent: { dark: "#A8CBD8", light: "#3E6E80" },
  particles: {
    shape: "snow",
    direction: "fall",
    size: [3, 7],
    density: 1,
    colors: {
      dark: ["#FFFFFF", "#F4EFE5", "#CFE0E8"],
      // Pale snow vanished on norbo's cream: slate tints read on it.
      light: ["#8DA5B2", "#A3B8C3", "#728F9E"],
    },
  },
};
