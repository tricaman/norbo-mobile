import type {
  ActiveSeason,
  ParticleLook,
  SeasonIntensity,
  SeasonPack,
  SeasonalThemeDto,
} from "../types/seasons.types.ts";
import { SEASON_PACKS } from "./packs/index.ts";

/*
 * Pure season rules: which theme the app draws, its particle fields, the
 * tab bar drift, and who is never decorated. The explicit `.ts` extensions
 * let `node --test` load this file directly.
 */

/** Room a particle travels outside the field before it wraps, in points. */
export const PARTICLE_MARGIN = 24;

/** setTimeout fires at once past 2^31 - 1 ms (about 24.8 days). */
export const MAX_TIMEOUT_MS = 2_147_483_647;

/** Where particles fall: the band behind a tab header, or a pet's photo. */
export type ParticleField = "band" | "hero";

const BASE_COUNT: Record<ParticleField, Record<SeasonIntensity, number>> = {
  band: { light: 8, medium: 12, strong: 18 },
  hero: { light: 10, medium: 18, strong: 28 },
};

/**
 * The season to draw now.
 *
 * @param theme - what the API returned, if anything
 * @param now - epoch ms
 * @param packs - the packs this build ships
 * @returns the season, or null when the app stays plain
 */
export function resolveSeason(
  theme: SeasonalThemeDto | null | undefined,
  now: number,
  packs: Readonly<Record<string, SeasonPack>> = SEASON_PACKS,
): ActiveSeason | null {
  if (!theme) {
    return null;
  }

  const pack = packs[theme.pack];
  const startsAt = Date.parse(theme.startsAt);
  const endsAt = Date.parse(theme.endsAt);

  if (!pack || Number.isNaN(startsAt) || Number.isNaN(endsAt)) {
    return null;
  }

  if (now < startsAt || now >= endsAt) {
    return null;
  }

  return {
    id: theme.id,
    pack,
    effects: theme.effects,
    intensity: theme.intensity,
    greeting: theme.greeting,
    endsAt,
  };
}

/**
 * How long to wait before re-reading the clock at the theme's end.
 *
 * @param endsAt - ISO end of the theme
 * @param now - epoch ms
 * @returns ms to wait, capped where setTimeout overflows, or null when the
 * theme is over or its end is unreadable
 */
export function endTimerDelay(endsAt: string, now: number): number | null {
  const wait = Date.parse(endsAt) - now;

  if (!(wait > 0)) {
    return null;
  }

  return Math.min(wait, MAX_TIMEOUT_MS);
}

/**
 * The grief rule: a deceased pet is never decorated, anywhere. Read from the
 * pet at render time, so a pet marked deceased loses it on the next render.
 *
 * @param pet - anything carrying the pet's life status
 * @returns true only for a living pet
 */
export function decoratesPet(pet: { lifeStatus: string }): boolean {
  return pet.lifeStatus !== "DECEASED";
}

/**
 * Whether a language writes right to left; the greeting card mirrors for it.
 *
 * @param language - a language code, bare or region-tagged
 * @returns true for Arabic and Urdu
 */
export function isRtlLanguage(language: string): boolean {
  const base = language.split("-")[0];

  return base === "ar" || base === "ur";
}

/**
 * How many particles to draw.
 *
 * @param look - the pack's particles
 * @param level - the admin intensity
 * @param field - the header band or a pet's photo
 * @returns the count, at least one
 */
export function particleCount(
  look: ParticleLook,
  level: SeasonIntensity,
  field: ParticleField,
): number {
  return Math.max(1, Math.round(BASE_COUNT[field][level] * look.density));
}

/** One particle of a field, in units independent of the screen size. */
export interface Particle {
  /** Horizontal position, 0..1 of the width. */
  x: number;
  /** Starting point along its path, 0..1. */
  y: number;
  size: number;
  /** Share of the field height traveled per second. */
  speed: number;
  /** Side-to-side swing, in points. */
  sway: number;
  /** Swing speed, radians per second. */
  swayRate: number;
  phase: number;
  /** Rotation speed, radians per second (confetti only). */
  spin: number;
  /** Index into the pack palette. */
  color: number;
  /** Snow only: a stroked six-armed flake instead of a dot. */
  flake: boolean;
}

/**
 * A seeded random source (Park-Miller), so fields are deterministic.
 *
 * @param seed - any positive integer
 * @returns a function yielding numbers in [0, 1]
 */
function seeded(seed: number): () => number {
  let state = Math.max(1, Math.floor(seed));

  return () => {
    state = (state * 16807) % 2147483647;

    return (state - 1) / 2147483646;
  };
}

/**
 * A deterministic particle field: the same seed always lays out the same
 * field, so a screen does not reshuffle on every render.
 *
 * @param look - the pack's particles
 * @param count - how many
 * @param seed - any positive integer
 * @returns the particles
 */
export function makeParticles(
  look: ParticleLook,
  count: number,
  seed: number,
): Particle[] {
  const random = seeded(seed);
  const [min, max] = look.size;
  const colors = Math.min(look.colors.dark.length, look.colors.light.length);

  return Array.from({ length: count }, (_, i) => {
    const flake = look.shape === "snow" && i % 6 === 0;
    const size = flake ? max + 4 + random() * 4 : min + random() * (max - min);
    // Larger reads as nearer: nearer particles cross the field faster.
    const near = flake ? 1 : (size - min) / (max - min || 1);
    const seconds =
      (look.direction === "rise" ? 14 : 12) * (1.3 - near * 0.5) + random() * 3;

    return {
      x: random(),
      y: random(),
      size,
      speed: 1 / seconds,
      sway: 6 + random() * 14,
      swayRate: 1.2 + random() * 1.4,
      phase: random() * Math.PI * 2,
      spin: look.shape === "confetti" ? (random() - 0.5) * 6 : 0,
      color: i % colors,
      flake,
    };
  });
}

/**
 * Where a particle is after `seconds`: it travels along its path, swings
 * side to side, and wraps around through the margin.
 *
 * @param p - the particle
 * @param seconds - time since the field started
 * @param width - field width, points
 * @param height - field height, points
 * @param direction - falling or rising
 * @returns center and rotation
 */
export function particleAt(
  p: Particle,
  seconds: number,
  width: number,
  height: number,
  direction: "fall" | "rise",
): { x: number; y: number; angle: number } {
  "worklet";
  const span = height + PARTICLE_MARGIN * 2;
  const traveled = (p.y * span + seconds * p.speed * height) % span;

  return {
    x: p.x * width + Math.sin(seconds * p.swayRate + p.phase) * p.sway,
    y:
      direction === "fall"
        ? traveled - PARTICLE_MARGIN
        : height + PARTICLE_MARGIN - traveled,
    angle: seconds * p.spin,
  };
}

/**
 * A snow drift resting on a straight edge between x0 and x1: a lumpy top
 * rising from the edge, and a few drips just under it.
 *
 * @param x0 - left end, points
 * @param x1 - right end, points
 * @param edge - y of the edge the drift rests on
 * @param seed - any positive integer, for the lumps
 * @returns `top`, the lumpy line alone (for an outline), and `fill`, the
 * closed shape
 */
export function driftPath(
  x0: number,
  x1: number,
  edge: number,
  seed: number,
): { top: string; fill: string } {
  const random = seeded(seed);
  const n = Math.max(2, Math.round((x1 - x0) / 30));
  const span = x1 - x0 - 24;
  const r = (v: number): string => String(Math.round(v * 10) / 10);
  let top = `M${r(x0)} ${r(edge)}Q${r(x0 + 3)} ${r(edge - 6)} ${r(x0 + 12)} ${r(edge - 7)}`;

  for (let i = 1; i <= n; i++) {
    const xe = x0 + 12 + (span * i) / n;
    const xm = xe - span / n / 2;

    top += `Q${r(xm)} ${r(edge - 10 - random() * 3)} ${r(xe)} ${r(edge - 6.5 - random() * 2)}`;
  }

  top += `Q${r(x1 - 3)} ${r(edge - 6)} ${r(x1)} ${r(edge)}`;

  const drips =
    `L${r(x1 - 18)} ${r(edge)}Q${r(x1 - 22)} ${r(edge + 4)} ${r(x1 - 26)} ${r(edge)}` +
    `L${r(x0 + 34)} ${r(edge)}Q${r(x0 + 30)} ${r(edge + 4.5)} ${r(x0 + 26)} ${r(edge)}Z`;

  return { top, fill: top + drips };
}
