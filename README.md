# norbo-mobile

The norbo app for iOS and Android. It keeps track of a pet's life: profile and
health timeline, reminders with push notifications, expenses, photo albums, the
Services tools and guides, the pet places map, news and badges. It works for
any animal, from dogs and cats to fish, reptiles and farm animals. There is no
web build.

## Tech stack

| Layer        | Choice                                                     |
| ------------ | ---------------------------------------------------------- |
| Framework    | Expo SDK 55 (bare), React Native 0.83 (New Architecture)   |
| Navigation   | Expo Router (file-based)                                   |
| Styling      | react-native-unistyles v3                                  |
| Client state | Zustand                                                    |
| Server state | TanStack Query v5 over axios                               |
| Storage      | react-native-mmkv                                          |
| Animations   | react-native-reanimated, @shopify/react-native-skia        |
| Auth         | BetterAuth session from norbo-api                          |
| Push         | FCM/APNs, rendered with Notifee                            |
| Maps         | react-native-maps (Apple Maps on iOS, Google Maps on Android) |
| i18n         | i18next, 16 languages in `src/i18n/locales`                |

## Prerequisites

### Node and pnpm

```bash
nvm use          # .nvmrc pins Node 24 (22.18+ works: pnpm test strips TypeScript natively)
pnpm --version   # 9+
```

### Firebase

Push notifications use two Firebase projects, **dev** and **prod**. Their
config files are gitignored, so put them locally under `firebase/`:

```
firebase/
├── dev/
│   ├── google-services.json          # dev project (Android)
│   └── GoogleService-Info.plist      # dev project (iOS)
└── prod/
    ├── google-services.json          # prod project (Android)
    └── GoogleService-Info.plist      # prod project (iOS)
```

`app.config.ts` picks the files and the bundle id from `APP_VARIANT`:

| Variant       | Bundle id / package             | Firebase files  |
| ------------- | ------------------------------- | --------------- |
| `development` | `app.mariustrica.norbo.dev`     | `firebase/dev`  |
| `preview`     | `app.mariustrica.norbo.preview` | `firebase/prod` |
| `production`  | `app.mariustrica.norbo`         | `firebase/prod` |

Each bundle id must be registered as an app in its Firebase project. If you
change a bundle id, download new config files.

### Backend

The app talks to norbo-api. Copy `.env.example` to `.env` and set at least:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
ANDROID_MAPS_API_KEY=...   # Maps SDK for Android
```

## Setup

```bash
pnpm install
cd ios && pod install && cd ..
pnpm ios        # or: pnpm android
```

Expo Go is not supported: the app needs native modules (Notifee, MMKV,
Firebase) that Expo Go doesn't include. Use a development build.

## Development

```bash
pnpm start       # Metro (APP_VARIANT=development by default)
pnpm ios         # run on an iOS simulator or device
pnpm android     # run on an Android emulator or device
pnpm typecheck   # tsc
pnpm test        # node --test on src/**/*.test.ts
pnpm lint        # expo lint
```

## Releases

Builds run locally with fastlane (`fastlane ios beta` for the UAT build on
TestFlight, `fastlane ios prod` for production). `DEPLOY.md` covers the whole
flow for both stores, including signing and store metadata.

## Project structure

```
src/
  app/              # Expo Router screens
    (auth)/         # sign-in: social providers and email OTP
    (tabs)/         # home, expenses, notifications, profile, services
    onboarding/     # terms, welcome steps, tools disclaimer
    pets/           # pet profile, booklet, events, weights, albums, memorial
    reminders/      # reminders list (detail in reminder/)
    tool/           # Services tools
    settings/       # account, language, theme, notifications, report
  components/       # shared UI
  hooks/            # data and feature hooks
  i18n/             # i18next setup and locales
  services/         # API clients, push notifications
  shared/           # contracts copied from norbo-api (do not edit by hand)
  stores/           # Zustand stores
  theme/            # unistyles tokens and themes
  seasons/          # seasonal themes
  types/            # shared types
  utils/            # pure helpers
```

## Authentication

Sign-in uses a 6-digit code sent by email (BetterAuth `emailOTP`), Google, or
Sign in with Apple on iOS. A terms screen follows the first sign-in.

The session token is kept in the auth store and sent as a manual `Cookie`
header: the axios client runs with `withCredentials: false`, so a `Set-Cookie`
response is never stored by the platform (see `src/services/api.ts`).

## Push notifications

FCM delivers the payloads and Notifee displays them. Reminder notifications
have two actions, "done" and "tomorrow", labeled in the app language
(`src/services/reminder-action-labels.ts`). The background handlers are
registered in `src/entry.ts`, outside the React tree, so Android headless JS
can find them.

## Contributor notes

`AGENTS.md` holds the coding conventions and architecture notes for this
project.
