import type { SeasonalThemeDto } from "@/types/seasons.types";
import { api } from "./api";

/**
 * Seasonal theme read API. The server resolves the greeting to the caller's
 * language (the axios interceptor sends `Accept-Language`) and serves only a
 * theme meant for `country`.
 */
export const seasonsApi = {
  getCurrent: (country: string | null) =>
    api.get<{ theme: SeasonalThemeDto | null }>("/seasonal-themes/current", {
      params: country ? { country } : undefined,
    }),
} as const;
