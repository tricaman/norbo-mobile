import { createMMKV } from "react-native-mmkv";
import { create } from "zustand";

/**
 * Seasonal theme state of this device: the greeting cards the user closed,
 * and a clock tick. The theme itself is server state (TanStack Query,
 * `useSeason`); this store never holds it.
 */
const storage = createMMKV({ id: "norbo-seasons" });
const DISMISSED_KEY = "dismissedGreetings";

/**
 * Theme ids whose greeting card was closed, as persisted.
 *
 * @returns the ids, empty when missing or unreadable
 */
function readDismissed(): string[] {
  try {
    const parsed: unknown = JSON.parse(storage.getString(DISMISSED_KEY) ?? "[]");

    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

interface SeasonsState {
  /** Theme ids whose greeting card the user closed. */
  dismissed: string[];
  /** Epoch ms, bumped so `useSeason` re-reads the time when a theme ends. */
  clock: number;
  /** Hide a theme's greeting card for good on this device. */
  dismissGreeting: (themeId: string) => void;
  /** Re-read the time. */
  tick: () => void;
}

/** Seasonal theme state of this device, persisted in MMKV. */
export const useSeasonsStore = create<SeasonsState>((set, get) => ({
  dismissed: readDismissed(),
  clock: Date.now(),
  dismissGreeting: (themeId) => {
    if (get().dismissed.includes(themeId)) {
      return;
    }

    const next = [...get().dismissed, themeId];

    storage.set(DISMISSED_KEY, JSON.stringify(next));
    set({ dismissed: next });
  },
  tick: () => set({ clock: Date.now() }),
}));
