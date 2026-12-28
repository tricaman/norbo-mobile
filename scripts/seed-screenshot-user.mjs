/**
 * Fills one demo account per store language with pets, photos, booklet,
 * reminders and expenses, so the store screenshots show real-looking data in
 * the language of the listing.
 *
 *   node scripts/seed-screenshot-user.mjs it-IT [en-US ...]
 *
 * Reads the texts from `store/copy/<locale>.json` and signs in as
 * `<locale>@shots.norbo.app` through the reviewer backdoor, so norbo-api must
 * run locally with REVIEWER_BACKDOOR_ENABLED=true, that address in
 * REVIEWER_BACKDOOR_EMAILS and the MEDIA_STORAGE_* variables unset. Use a copy
 * of the dev database: every run adds a new set of pets.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const BASE = process.env.API_BASE ?? "http://localhost:3000";
const OTP = process.env.REVIEW_OTP ?? "374185";

if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  throw new Error(`Demo data goes to a local API only, not ${BASE}`);
}

/** Catalog species, so the app shows the breed in its own language. */
const SPECIES = {
  dog: "e994c0f8-cdde-4fb6-bcda-b0f324fced5e",
  cat: "092dbcff-f522-49b6-bd8f-2247e5fecd4c",
  rabbit: "c0a647c5-6956-4770-befd-e2edd41f9a98",
  fish: "5c7e6458-bdc9-4729-a7a6-93a47ea32127",
  bird: "13685171-74ff-4636-b0fd-12125616a260",
  tortoise: "af2c5d98-c690-4424-a2ca-757cd8b8e7f2",
};

/**
 * The star's photos, one row per album. Italian and English show the page of
 * one album with all of them; the app never translated that page's button, so
 * the other languages show the list of the four albums.
 */
const ALBUMS = {
  dog: [
    ["dog-puppy-1", "dog-puppy-2"],
    ["dog-1", "dog-9", "dog-2", "dog-3"],
    ["dog-7", "dog-6", "dog-8"],
    ["dog-4", "dog-10", "dog-5"],
  ],
  cat: [["cat-6", "cat-1", "cat-2"], ["cat-3"], ["cat-4", "cat-7", "cat-5", "cat-9"], ["cat-8"]],
};

/** The dog's single album, in the order its page shows the photos. */
const ALBUM = [
  "dog-1", "dog-6", "dog-puppy-1", "dog-9", "dog-4", "dog-8",
  "dog-puppy-2", "dog-3", "dog-10", "dog-7", "dog-2", "dog-5",
];

/** The star's weight in kg, oldest first. */
const WEIGHTS = { dog: [27.8, 28.9, 29.6, 30.2, 30.5], cat: [3.4, 3.7, 3.9, 4.1, 4.2] };

/**
 * The only app languages with translated dates. The others get reminders for
 * today and tomorrow alone, which the Home tab names in every language, and
 * none for the star, whose page would show an English month.
 */
const TRANSLATED_DATES = ["it", "en"];

/**
 * The app mistranslates "neutered" here ("impotent" in Hindi, "safe" in
 * Bengali), so these languages leave it out of the pet's page.
 */
const WRONG_NEUTERED = ["hi-IN", "bn-BD"];

/**
 * An ISO instant `days` from today at a round hour, so no screen shows an odd
 * minute.
 *
 * @param {number} days
 * @param {number} [hour]
 */
function day(days, hour = 10) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);

  return date.toISOString();
}

/** @param {string} locale */
async function seed(locale) {
  const { appLanguage, demo } = JSON.parse(
    readFileSync(join(root, "store/copy", `${locale}.json`), "utf8"),
  );
  const email = `${locale.toLowerCase()}@shots.norbo.app`;
  let cookie = "";

  async function api(method, path, body) {
    const response = await fetch(BASE + path, {
      method,
      headers: {
        Origin: BASE,
        ...(body && { "Content-Type": "application/json" }),
        ...(cookie && { Cookie: cookie }),
      },
      body: body && JSON.stringify(body),
    });
    const session = /better-auth\.session_token=[^;]+/.exec(
      response.headers.get("set-cookie") ?? "",
    );

    if (session) {
      cookie = session[0];
    }

    const text = await response.text();

    if (!response.ok) {
      throw new Error(`${method} ${path}: ${response.status} ${text.slice(0, 400)}`);
    }

    return text ? JSON.parse(text) : null;
  }

  async function upload(name, context, contextRef) {
    const bytes = readFileSync(join(root, "scripts/screenshot-assets", `${name}.jpg`));
    const { assetId, uploadUrl } = await api("POST", "/media/upload-url", {
      context,
      contextRef,
      mimeType: "image/jpeg",
      sizeBytes: bytes.length,
    });
    const put = await fetch(new URL(uploadUrl, BASE), {
      method: "PUT",
      headers: { "Content-Type": "image/jpeg" },
      body: bytes,
    });

    if (!put.ok) {
      throw new Error(`Photo ${name}: ${put.status}`);
    }

    await api("POST", `/media/${assetId}/confirm`);

    return assetId;
  }

  async function pet(kind, category, sex, ageDays) {
    const { id } = await api("POST", "/pets", {
      category,
      sex,
      name: demo.pets[kind],
      speciesId: SPECIES[kind],
      birthDate: day(-ageDays),
      sterilized:
        (kind === "dog" || kind === "cat") && !WRONG_NEUTERED.includes(appLanguage) ? true : null,
      photoMediaAssetId: await upload(`${kind}-1`, "PET_PHOTO", "pet:new"),
    });

    return id;
  }

  await api("POST", "/auth/otp/send", { email, type: "sign-in" });
  await api("POST", "/auth/sign-in/email-otp", { email, otp: OTP });
  await api("POST", "/auth/accept-terms");
  await api("POST", "/auth/accept-tools-disclaimer");
  await api("PATCH", "/auth/me", { name: demo.owner });
  await api("PATCH", "/auth/me/preferences", { preferredLanguage: appLanguage, theme: "light" });

  // The app lists the newest pet first.
  await pet("tortoise", "REPTILE", "MALE", 365 * 6);
  const bird = await pet("bird", "BIRD", "FEMALE", 300);
  const fish = await pet("fish", "FISH_SALTWATER", "UNKNOWN", 420);
  const rabbit = await pet("rabbit", "MAMMAL_SMALL", "MALE", 500);
  const main = {
    cat: () => pet("cat", "MAMMAL_CAT", "FEMALE", 365 * 2 + 40),
    dog: () => pet("dog", "MAMMAL_DOG", "MALE", 365 * 3 + 60),
  };
  const other = await main[demo.star === "dog" ? "cat" : "dog"]();
  const star = await main[demo.star]();

  await api("PUT", `/pets/${star}/booklet`, {
    microchipNumber: "380260004518273",
  });

  const { events, reminders, expenses } = demo;
  const visit = { reason: events.checkup };

  for (const [type, title, days, extra] of [
    ["VACCINATION", events.polyvalent, -24, { vaccineName: events.polyvalent }],
    ["VET_VISIT", events.checkup, -24, visit],
    ["PARASITE_TREATMENT", events.parasite, -30, {}],
    ["VET_VISIT", events.dental, -96, { reason: events.dental }],
    ["VACCINATION", events.rabies, -210, { vaccineName: events.rabies }],
  ]) {
    await api("POST", `/pets/${star}/events`, {
      mode: "past",
      type,
      title,
      occurredAt: day(days),
      extra,
      includeInBooklet: true,
    });
  }

  for (const [index, days] of [-330, -240, -150, -90, -24].entries()) {
    await api("POST", `/pets/${star}/events`, {
      mode: "past",
      type: "WEIGHT_RECORD",
      title: events.weight,
      occurredAt: day(days),
      extra: { weightMg: Math.round(WEIGHTS[demo.star][index] * 1_000_000) },
    });
  }

  const agenda = TRANSLATED_DATES.includes(appLanguage)
    ? [
        ["HEALTH_EVENT", star, reminders.parasite, 0, 20],
        ["HEALTH_EVENT", other, reminders.vaccine, 1, 10],
        ["HEALTH_EVENT", rabbit, reminders.rabbit, 3, 17],
        ["HEALTH_EVENT", star, reminders.checkup, 9, 11],
        ["HEALTH_EVENT", other, reminders.dewormer, 12, 20],
        ["ADMIN", star, reminders.insurance, 21, 9],
        ["HEALTH_EVENT", star, reminders.rabies, 45, 10],
      ]
    : [
        ["HEALTH_EVENT", other, reminders.parasite, 0, 21],
        ["HEALTH_EVENT", other, reminders.vaccine, 1, 10],
        ["HEALTH_EVENT", rabbit, reminders.rabbit, 1, 11],
        ["HEALTH_EVENT", bird, reminders.checkup, 1, 17],
        ["MAINTENANCE", fish, reminders.water, 1, 19],
      ];

  for (const [subjectType, petId, title, days, hour] of agenda) {
    await api("POST", "/reminders", { subjectType, petId, title, dueAt: day(days, hour), recurrence: null });
  }

  // The app records every expense in euros, so other countries have none.
  const receipts = expenses ? [
    [star, "VET", expenses.visit, 60, -24],
    [star, "VET", expenses.vaccine, 45, -24],
    [star, "FOOD", expenses.food, 42.9, -8],
    [other, "FOOD", expenses.food, 23.5, -12],
    [star, "GROOMING", expenses.grooming, 35, -40],
    [fish, "ACCESSORIES", expenses.aquarium, 28.9, -55],
    [other, "VET", expenses.vaccine, 40, -78],
    [star, "FOOD", expenses.food, 42.9, -70],
    [star, "ACCESSORIES", expenses.accessory, 39, -110],
    [star, "GROOMING", expenses.grooming, 35, -135],
    [other, "FOOD", expenses.food, 23.5, -130],
    [star, "FOOD", expenses.food, 42.9, -165],
    [rabbit, "VET", expenses.visit, 38, -195],
    [star, "FOOD", expenses.food, 42.9, -225],
    [other, "VET", expenses.visit, 50, -255],
    [star, "FOOD", expenses.food, 42.9, -290],
    [star, "GROOMING", expenses.grooming, 35, -320],
  ] : [];

  for (const [petId, category, description, amount, days] of receipts) {
    await api("POST", "/expenses", { petId, category, description, amount, occurredAt: day(days) });
  }

  const albums = demo.albums
    ? demo.albums.map((title, index) => [title, ALBUMS[demo.star][index]])
    : [[demo.album, ALBUM]];
  let album;

  // The app lists the newest album first.
  for (const [title, names] of albums.reverse()) {
    const mediaAssetIds = [];

    for (const name of names) {
      mediaAssetIds.push(await upload(name, "PET_PHOTO_ALBUM", `pet:${star}`));
    }

    album = await api("POST", `/pets/${star}/albums`, { title, mediaAssetIds });
  }

  console.log(JSON.stringify({ locale, email, star, album: album.id }));
}

const locales = process.argv.slice(2);

if (locales.length === 0) {
  throw new Error("Pass at least one locale, for example it-IT");
}

for (const locale of locales) {
  await seed(locale);
}
