/** Particle density, chosen in the admin panel; never changes the look. */
export type SeasonIntensity = "light" | "medium" | "strong";

/** Where a live theme shows; one switch each in the admin panel. */
export interface SeasonEffects {
  tabBar: boolean;
  tabHeaders: boolean;
  emblem: boolean;
  greeting: boolean;
  petCards: boolean;
  petHero: boolean;
}

/** A greeting resolved by the API to the user's language. */
export interface SeasonGreeting {
  language: string;
  title: string;
  body: string;
}

/** The live theme as `GET /seasonal-themes/current` returns it. */
export interface SeasonalThemeDto {
  id: string;
  /** Pack key; a build that does not ship it stays plain. */
  pack: string;
  startsAt: string;
  endsAt: string;
  intensity: SeasonIntensity;
  effects: SeasonEffects;
  greeting: SeasonGreeting | null;
}

/** How a pack's particles look and move. */
export interface ParticleLook {
  shape: "snow" | "heart" | "mimosa" | "confetti";
  /** Snow, mimosa and confetti fall; hearts rise. */
  direction: "fall" | "rise";
  /** Smallest and largest particle, in points. */
  size: readonly [number, number];
  /** Share of the base count: large shapes need fewer to look as dense. */
  density: number;
  /** One palette per scheme: light reads on cream, dark on near-black. */
  colors: { dark: readonly string[]; light: readonly string[] };
}

/** A season pack compiled into the app, keyed like norbo-api `SEASON_PACKS`. */
export interface SeasonPack {
  key: string;
  /** 24x24 stroke path: emblem, greeting icon, card badge. */
  emblem: string;
  /** Emblem color per scheme; 4.5:1 on the app background. */
  accent: { dark: string; light: string };
  particles: ParticleLook;
}

/** The season the app draws right now. */
export interface ActiveSeason {
  id: string;
  pack: SeasonPack;
  effects: SeasonEffects;
  intensity: SeasonIntensity;
  greeting: SeasonGreeting | null;
  /** Epoch ms at which the app drops the theme by itself. */
  endsAt: number;
}
