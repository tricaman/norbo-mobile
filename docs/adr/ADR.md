# Architecture Decision Records

Every decision this project has taken, newest first. The numbered files in
this directory are the source of truth; this index is generated from them by
`webidoo_process_adr`, so editing it by hand is work the next call throws away.

## Index

| # | Title | Date | Status | Tags |
|---|-------|------|--------|------|
| [001](001-in-app-review-prompt-fires-on-a-completed-care-task-the-settings-row-opens-the-s.md) | In-app review prompt fires on a completed care task; the settings row opens the store listing | 2026-10-03 | accepted | mobile, growth, store-review |

## What each decision says

The opening sentence of each decision and of what it cost, lifted from the
file. Where a line stops short the rest is in the ADR.

| ADR | Decision | Consequence |
|-----|----------|-------------|
| [001](001-in-app-review-prompt-fires-on-a-completed-care-task-the-settings-row-opens-the-s.md) | Add expo-store-review 55.0.18 (the SDK 55 version). | Positive: the sheet appears right after norbo visibly did its job, never at launch, never on day one, and never after a clock correction; the settings row always does something visible; the trigger lives in two hooks... |

## By theme

Tags carried by 3 or more decisions. A decision appears under every
theme it carries, and the early ADRs that predate the tag field are listed last.

## Operating rules

- Record a structural decision with `webidoo_process_adr`, when it is taken.
- Never rewrite an accepted decision. Supersede it with a new one that says why.
- Never edit this file. Edit the ADR and let the next call regenerate it.
