import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { SeasonPack, SeasonalThemeDto } from "../types/seasons.types.ts";
import { SEASON_PACKS } from "./packs/index.ts";
import {
  MAX_TIMEOUT_MS,
  PARTICLE_MARGIN,
  decoratesPet,
  driftPath,
  endTimerDelay,
  isRtlLanguage,
  makeParticles,
  particleAt,
  particleCount,
  resolveSeason,
} from "./season.utils.ts";

const EFFECTS = {
  tabBar: true,
  tabHeaders: true,
  emblem: true,
  greeting: true,
  petCards: true,
  petHero: true,
};

const THEME: SeasonalThemeDto = {
  id: "t1",
  pack: "christmas",
  startsAt: "2026-12-10T00:00:00.000Z",
  endsAt: "2027-01-07T00:00:00.000Z",
  intensity: "medium",
  effects: EFFECTS,
  greeting: null,
};

const NOW = Date.parse("2026-12-20T12:00:00.000Z");

describe("pack registry", () => {
  it("ships the four packs the API can schedule, keyed by their own key", () => {
    assert.deepEqual(Object.keys(SEASON_PACKS).sort(), [
      "christmas",
      "labor-day",
      "valentines",
      "womens-day",
    ]);

    for (const [key, pack] of Object.entries(SEASON_PACKS)) {
      assert.equal(pack.key, key);
    }
  });
});

describe("resolveSeason", () => {
  it("draws the live theme with its pack", () => {
    const season = resolveSeason(THEME, NOW);

    assert.equal(season?.pack.key, "christmas");
    assert.equal(season?.endsAt, Date.parse(THEME.endsAt));
    assert.equal(season?.intensity, "medium");
  });

  it("stays plain with no theme", () => {
    assert.equal(resolveSeason(null, NOW), null);
    assert.equal(resolveSeason(undefined, NOW), null);
  });

  it("stays plain for a pack this build does not ship", () => {
    assert.equal(resolveSeason({ ...THEME, pack: "easter" }, NOW), null);
  });

  it("stays plain outside the window, end exclusive", () => {
    assert.equal(resolveSeason(THEME, Date.parse(THEME.startsAt) - 1), null);
    assert.equal(resolveSeason(THEME, Date.parse(THEME.endsAt)), null);
    assert.notEqual(resolveSeason(THEME, Date.parse(THEME.startsAt)), null);
  });

  it("stays plain on unreadable dates", () => {
    assert.equal(resolveSeason({ ...THEME, endsAt: "soon" }, NOW), null);
  });

  it("reads packs from the registry it is given", () => {
    const only: Record<string, SeasonPack> = {
      valentines: SEASON_PACKS.valentines,
    };

    assert.equal(resolveSeason(THEME, NOW, only), null);
  });
});

describe("particleCount", () => {
  const snow = SEASON_PACKS.christmas.particles;
  const hearts = SEASON_PACKS.valentines.particles;

  it("scales the band and the hero by intensity", () => {
    assert.deepEqual(
      (["light", "medium", "strong"] as const).map((level) =>
        particleCount(snow, level, "band"),
      ),
      [8, 12, 18],
    );
    assert.deepEqual(
      (["light", "medium", "strong"] as const).map((level) =>
        particleCount(snow, level, "hero"),
      ),
      [10, 18, 28],
    );
  });

  it("draws fewer large shapes, never none", () => {
    assert.equal(particleCount(hearts, "medium", "hero"), 9);
    assert.ok(
      particleCount({ ...hearts, density: 0.01 }, "light", "band") >= 1,
    );
  });
});

describe("makeParticles", () => {
  const look = SEASON_PACKS.christmas.particles;

  it("lays out the same field for the same seed", () => {
    assert.deepEqual(makeParticles(look, 12, 7), makeParticles(look, 12, 7));
    assert.notDeepEqual(
      makeParticles(look, 12, 7),
      makeParticles(look, 12, 8),
    );
    assert.equal(makeParticles(look, 12, 7).length, 12);
  });

  it("keeps every particle inside its unit box and palette", () => {
    for (const p of makeParticles(look, 40, 3)) {
      assert.ok(p.x >= 0 && p.x <= 1);
      assert.ok(p.y >= 0 && p.y <= 1);
      assert.ok(p.color < look.colors.light.length);
    }
  });
});

describe("particleAt", () => {
  it("wraps through the margin instead of leaving the field", () => {
    const [p] = makeParticles(SEASON_PACKS.christmas.particles, 1, 5);

    for (const seconds of [0, 3, 17, 120, 999]) {
      const at = particleAt(p, seconds, 390, 220, "fall");

      assert.ok(at.y >= -PARTICLE_MARGIN && at.y <= 220 + PARTICLE_MARGIN);
    }
  });

  it("moves hearts up and snow down", () => {
    const [p] = makeParticles(SEASON_PACKS.christmas.particles, 1, 5);
    const fall = particleAt(p, 0.1, 390, 1000, "fall").y;
    const rise = particleAt(p, 0.1, 390, 1000, "rise").y;

    assert.ok(fall > particleAt(p, 0, 390, 1000, "fall").y);
    assert.ok(rise < particleAt(p, 0, 390, 1000, "rise").y);
  });
});

describe("decoratesPet (the grief rule)", () => {
  it("decorates a living pet only", () => {
    assert.equal(decoratesPet({ lifeStatus: "ALIVE" }), true);
    assert.equal(decoratesPet({ lifeStatus: "DECEASED" }), false);
  });
});

describe("isRtlLanguage", () => {
  it("mirrors Arabic and Urdu only", () => {
    assert.equal(isRtlLanguage("ar"), true);
    assert.equal(isRtlLanguage("ur"), true);
    assert.equal(isRtlLanguage("ar-EG"), true);
    assert.equal(isRtlLanguage("en"), false);
    assert.equal(isRtlLanguage("ro"), false);
  });
});

describe("endTimerDelay", () => {
  it("waits until the end, capped where setTimeout overflows", () => {
    assert.equal(endTimerDelay(THEME.endsAt, NOW), Date.parse(THEME.endsAt) - NOW);
    assert.equal(
      endTimerDelay("2030-01-01T00:00:00.000Z", NOW),
      MAX_TIMEOUT_MS,
    );
  });

  it("does not arm for an ended or unreadable theme", () => {
    assert.equal(endTimerDelay(THEME.startsAt, Date.parse(THEME.endsAt)), null);
    assert.equal(endTimerDelay("soon", NOW), null);
  });
});

describe("driftPath", () => {
  it("draws a closed drift from x0 to x1 on the edge, the same every time", () => {
    const a = driftPath(8, 150, 13, 7);

    assert.ok(a.fill.startsWith("M8 13"));
    assert.ok(a.fill.endsWith("Z"));
    assert.ok(a.top.endsWith("150 13"));
    assert.deepEqual(a, driftPath(8, 150, 13, 7));
  });
});
