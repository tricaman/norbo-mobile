import type { SeasonPack } from "../../types/seasons.types.ts";

/** Valentine's Day: rising hearts, a heart emblem in rose. */
export const VALENTINES: SeasonPack = {
  key: "valentines",
  emblem:
    "M12 20.5s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1z",
  accent: { dark: "#EE97A6", light: "#B5485F" },
  particles: {
    shape: "heart",
    direction: "rise",
    size: [9, 16],
    density: 0.5,
    colors: {
      dark: ["#EE97A6", "#F5BCC6", "#DD7488"],
      light: ["#D9687E", "#E899A7", "#C2506A"],
    },
  },
};
