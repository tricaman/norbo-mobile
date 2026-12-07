import type { SeasonPack } from "../../types/seasons.types.ts";

/** Women's Day: falling mimosa in norbo gold, a mimosa sprig emblem. */
export const WOMENS_DAY: SeasonPack = {
  key: "womens-day",
  emblem:
    "M5 21C8.5 17.5 11.8 12.6 13.4 6.9M11 12.2l-1.3-1.6M12.6 9.1l3.2-.9M9 16.1l4.4-1.7M11.2 4.7a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0M6.6 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15.8 7.8a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13.4 14a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  accent: { dark: "#F2CC6B", light: "#8A6516" },
  particles: {
    shape: "mimosa",
    direction: "fall",
    size: [7, 12],
    density: 0.6,
    colors: {
      dark: ["#E6B863", "#F2CC6B", "#F7DD94"],
      light: ["#D4A24C", "#E3B84F", "#C79233"],
    },
  },
};
