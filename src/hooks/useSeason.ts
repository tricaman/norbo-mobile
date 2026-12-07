import { endTimerDelay, resolveSeason } from "@/seasons/season.utils";
import { seasonsApi } from "@/services/seasons.api";
import { useAuthStore } from "@/stores/auth.store";
import { useSeasonsStore } from "@/stores/seasons.store";
import type { ActiveSeason } from "@/types/seasons.types";
import { useQuery } from "@tanstack/react-query";
import { getLocales } from "expo-localization";
import { useEffect, useMemo } from "react";
import { AppState } from "react-native";

/** Query keys of the seasonal theme. */
export const seasonKeys = { current: ["season", "current"] as const };

/**
 * The region set on the device (its settings, not its location: no
 * permission prompt). It may be a numeric UN region such as `419`; the API
 * reads anything but two letters as unknown.
 */
const REGION = getLocales()[0]?.regionCode ?? null;

/**
 * The live theme as the API returns it, cached for 10 minutes.
 *
 * @returns the query
 */
function useSeasonQuery() {
  const isAuthed = useAuthStore((s) => s.isAuthed);

  return useQuery({
    queryKey: [...seasonKeys.current, REGION],
    queryFn: () => seasonsApi.getCurrent(REGION).then((r) => r.data.theme),
    enabled: isAuthed,
    staleTime: 10 * 60_000,
  });
}

/**
 * The season to draw now.
 *
 * @returns the season, or null: no theme for this region, a pack this build
 * does not ship, or past its end
 */
export function useSeason(): ActiveSeason | null {
  const { data } = useSeasonQuery();
  const clock = useSeasonsStore((s) => s.clock);

  // `clock` must be read, not just listed: the React Compiler keys memos on
  // what the body reads, and the tick is what re-reads the time at the end.
  return useMemo(
    () => resolveSeason(data, Math.max(clock, Date.now())),
    [data, clock],
  );
}

/**
 * Keeps the season fresh; mounted once in the root layout. Refetches when
 * the app returns to the foreground (TanStack's focusManager is not wired in
 * this app, so the listener is manual) and re-reads the time when the theme
 * ends, so it disappears on time even offline.
 */
export function useSeasonSync(): void {
  const { data, refetch } = useSeasonQuery();
  const isAuthed = useAuthStore((s) => s.isAuthed);
  const tick = useSeasonsStore((s) => s.tick);
  const clock = useSeasonsStore((s) => s.clock);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        tick();

        if (isAuthed) {
          void refetch();
        }
      }
    });

    return () => sub.remove();
  }, [isAuthed, refetch, tick]);

  useEffect(() => {
    const wait = data
      ? endTimerDelay(data.endsAt, Math.max(clock, Date.now()))
      : null;

    if (wait === null) {
      return;
    }

    const timer = setTimeout(tick, wait);

    return () => clearTimeout(timer);
    // A new `clock` re-arms the timer after a capped wait fires before the end.
  }, [data, tick, clock]);
}
