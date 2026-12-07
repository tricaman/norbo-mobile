import type { SeasonPack } from "../../types/seasons.types.ts";
import { CHRISTMAS } from "./christmas.ts";
import { LABOR_DAY } from "./laborDay.ts";
import { VALENTINES } from "./valentines.ts";
import { WOMENS_DAY } from "./womensDay.ts";

/**
 * Packs this build ships, by key. Adding a season = a file here, an entry
 * in norbo-api `SEASON_PACKS`, an app release. A key missing from this map
 * is ignored, so the API can schedule a pack before every user has the build.
 *
 * The explicit `.ts` extensions let `node --test` load this file directly.
 */
export const SEASON_PACKS: Readonly<Record<string, SeasonPack>> = {
  christmas: CHRISTMAS,
  valentines: VALENTINES,
  "womens-day": WOMENS_DAY,
  "labor-day": LABOR_DAY,
};
