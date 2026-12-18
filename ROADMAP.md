# Roadmap — Warzone Meta Hub

Source of truth for what is done and what is next. Agents: see `AGENTS.md` for roles and rules.

**Legend:** `[x]` done · `[ ]` todo · `[~]` in progress · `[!]` blocked
**Agents:** Planner · Data · Ingestion · API · Frontend · QA

## Next up

1. **T-051 / T-052** `/changes` page: latest nerfs and buffs, per-weapon history (API + Frontend)
2. **T-030** Editorial "best options" list loaded into `meta_snapshots` (Data)

> Update this list at the end of every task.

---

## Phase 0 — Foundation (done)

- [x] **T-000a** Scaffold Next.js 16 + Tailwind 4 + shadcn + TanStack Query + Zod + landing page
- [x] **T-000b** Drizzle schema: weapons, attachments, loadouts, meta snapshots, patches, data sources, sync runs (migrations `0000`–`0002`)
- [x] **T-000c** Seeds: data sources (`db:seed`), MW4 Warzone Season 1 weapon catalog (`db:seed:weapons`), M4 attachment sample (`db:seed:attachments`)
- [x] **T-000d** `GET /api/weapons` (search, category, pagination)
- [x] **T-000e** `GET /api/weapons/[slug]/attachments`
- [x] **T-000f** Agent skills installed in `.agents/skills` (shadcn, supabase, next cache, web guidance)

---

## Phase 1 — Hardening and housekeeping

- [x] **T-001** Align env documentation with the real `DB_*` convention — _Data_
  - Problem: `README.md` and `.env.example` describe `DATABASE_URL` / `DATABASE_DIRECT_URL`, but `src/lib/env/server.ts` and the seed scripts require `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`.
  - Acceptance: `.env.example` and README list the variables the code actually reads; a fresh clone can run the app and seeds following only the README.
- [x] **T-002** Verify Drizzle config env loading — _Data_
  - Problem: `drizzle.config.ts` imports `@/lib/env/server` before `dotenv/config`; check that `pnpm db:generate`, `db:migrate` and `db:studio` actually work and fix ordering/alias if not.
  - Acceptance: all three drizzle commands run against a configured DB; README notes any required setup.
  - Result: `db:generate` verified (with `.env.local` and `.env`). It failed with `.env.local` before the fix. `db:migrate` was later verified against a local Postgres together with all three seeds; `db:studio` is still unchecked.
- [ ] **T-003** Extract shared seed boilerplate — _Data_
  - Note: `scripts/load-env.mjs` already exists (added in T-002); seeds should import it instead of calling dotenv themselves.
  - Problem: env check and `postgres(...)` client are duplicated in the three seed scripts.
  - Acceptance: one `scripts/lib/db.mjs`; seeds behave identically and remain idempotent.
- [x] **T-006** Fix invalid `packageManager` field — _Data_
  - Problem: `"packageManager": "pnpm@12"` is not a full semver; corepack and pnpm 10 reject it ("expected a semver version").
  - Acceptance: set the exact version in use (run `pnpm -v`), e.g. `pnpm@12.x.y`; `corepack enable && pnpm install` works on a clean clone.
  - Result: pinned to `pnpm@9.15.9` (the version in use; lockfile is v9.0). README said "pnpm 12+", also corrected.
- [ ] **T-004** Test setup (Vitest) with first tests for validators — _QA_
  - Progress: runner, `vitest.config.mts` and `pnpm test` were added in T-021; validator tests are still pending.
  - Acceptance: `pnpm test` script; tests for `weaponListQuerySchema`, `weaponSlugSchema`, `weaponAttachmentEffectsSchema`.
- [ ] **T-005** CI workflow (lint, typecheck, test, build) — _QA_
  - Acceptance: GitHub Actions run on push and PR; build works without DB credentials or documents what it needs.

## Phase 2 — Weapons catalog (first full vertical slice)

- [x] **T-010** `GET /api/weapons/[slug]` — _API_
  - Acceptance: returns weapon with source metadata; `400` invalid slug, `404` not found; follows the error contract in `AGENTS.md`.
  - Result: response is `{ weapon, source, verification: { verifiedAt, sourceUrls } }`. Attachments stay in `/attachments`. `weaponSlugSchema` moved to `validators/weapons.ts`. Tested end-to-end against a local Postgres (200, 400, 404, 500).
- [x] **T-011** `features/weapons`: client API functions, query keys, hooks — _Frontend_
  - Acceptance: typed fetchers for list, detail and attachments; hooks use `makeQueryClient` defaults.
  - Result: `src/lib/api/client.ts` (`apiGet`, `ApiError`, `shouldRetryQuery`), `src/features/weapons/{schemas,api,queries,hooks}.ts`. Weapon categories moved to `src/lib/weapons.ts` (DB enum imports them; no migration). Global query retry now skips 4xx. Verified against a real API + seeded local DB (15 checks).
- [x] **T-012** `/weapons` page: list, search, category filter, pagination — _Frontend_
  - Acceptance: filters reflected in URL search params; loading, empty and error states; keyboard accessible.
  - Result: `src/app/weapons/page.tsx` (Suspense around the client explorer, required by `cacheComponents`), `src/features/weapons/components/{weapons-explorer,weapon-card}.tsx`, `src/features/weapons/search-params.ts` (URL parse/build, `q`, `category`, `page`). Search is debounced (300 ms) and resets the page; category and pagination use `router.push`. Cards link to `/weapons/[slug]` (page pending in T-013). Verified: lint, typecheck, build (with dummy `DB_*`). Not verified: behavior in a browser against a seeded DB.
- [x] **T-013** `/weapons/[slug]` page: details and attachments grouped by slot — _Frontend_
  - Acceptance: shows source attribution; "no verified effects" shown for empty `effects` (never as zero).
  - Result: `src/app/weapons/[slug]/page.tsx` (awaits `params` inside Suspense), `weapon-detail.tsx` (source, attribution, last verified, source URLs, 404/400 and error states), `attachment-card.tsx` (empty `effects` → "No verified effects"), `group-attachments.ts` and slot helpers in `src/lib/weapons.ts`. Verified: lint, typecheck, build (with dummy `DB_*`). Not verified: browser behavior against a seeded DB.
- [ ] **T-014** Landing page: real navigation and accurate status per area — _Frontend_
  - Acceptance: cards link to live sections; "Coming soon" only where truly pending.

## Phase 3 — Data ingestion and stats

- [x] **T-020** Spike: choose stat/meta data sources and check terms of use — _Planner + Ingestion_
  - Acceptance: short decision note (source, access method, terms URL, update frequency, risks) added to `src/server/README.md`.
  - Result: decision note in `src/server/README.md`. Official patch notes are the primary source (structured tables with before/after values). ggranked (terms disallow automation) and TrueGameData (disallows automated access) are link-out only. Meta "best options" are editorial. Scope reduced to nerfs/buffs and best options; daily cron.
- [x] **T-021** Patch notes adapter (callofduty.com) + Zod payload schemas (`src/server/providers`) — _Ingestion_
  - Acceptance: provider interface with one adapter; lists Warzone patches from the index, parses per-weapon adjustments (stat, before, after, percent) from a patch page; check `robots.txt`; identifiable `User-Agent`; payloads validated and normalized to domain types; tested against saved HTML fixtures.
  - Result: provider-neutral types and `PatchNotesProvider` in `src/server/providers/patch-notes.ts`; adapter in `src/server/providers/activision-patch-notes/` (`parse-index`, `parse-patch`, `robots`, `text`, `index`). Parses heading text in document order (not CSS classes), tolerates layout tables and spacer cells, and reports anything it does not understand as `warnings` instead of guessing. `direction` is only the numeric direction; whether up is a buff or a nerf is decided per stat in T-022. The provider reads `robots.txt` once per run (fails closed), sends `WarzoneMetaHubBot/0.1`, and only fetches `www.callofduty.com/patchnotes*`. Added `vitest` + `cheerio`, `pnpm test` (25 tests). **Not verified against the live site**: fixtures are synthetic (see `__fixtures__/README.md`). Check a real page with `PATCH_NOTES_HTML=/path/page.html pnpm test real-page`.
- [x] **T-022** Ingest `patches` and `weapon_balance_changes` — _Ingestion_
  - Acceptance: idempotent per patch slug and weapon; `changeType` is `buff`, `nerf` or `mixed` derived from the numbers (never guessed); `beforeValue`/`afterValue` kept; unknown weapons are reported, not created; source link stored. Replaces the former stat-snapshot ingestion (deferred to Backlog).
  - Result: `src/server/jobs/patch-notes/` (`stat-polarity`, `build-balance-changes`, `ingest-patch`, `types`) and `createPatchIngestionRepository(db)` in `src/server/repositories/patch-repository.ts`. `buff`/`nerf` only when every changed stat has a known polarity; `mixed` when both are certain; otherwise `adjusted`. No migration: before/after snapshots live in the existing jsonb columns (shape documented in `src/server/db/README.md`). Verified on a local Postgres 16 with the project migrations (idempotent re-run, unknown weapons not created) plus 29 unit tests. T-024 wires `createPatchIngestionRepository(db)` to the provider. Text-only adjustments are not copied; they are counted as `adjusted` and link to the source.
- [ ] **T-023** Expand attachment catalog beyond the M4 sample — _Data_ (low priority, not needed for the simple scope)
  - Acceptance: coverage for all seeded weapons or a documented list of gaps; unverified effects stay empty.
- [x] **T-024** Sync job with `sync_runs` logging + Vercel cron route — _Ingestion_
  - Acceptance: run status, counts and errors persisted; route protected by a secret; cron configured once per day in `vercel.json` (Hobby limit); the route holds all logic so the trigger can move to Vercel Schedules later.
  - Result: `src/server/jobs/sync-patch-notes.ts` (list → fetch → `ingestPatch`, per-patch error isolation, robots refusal aborts the run), `sync-runs.ts` + `createSyncRunRepository(db)`, `authorize-cron.ts` (constant-time Bearer check), route `src/app/api/cron/sync-patch-notes/route.ts` (`maxDuration = 60`, 401/503/500 contract), `vercel.json` (`0 6 * * *`), optional `CRON_SECRET` env. Run status: `succeeded`, `partially_succeeded` (some patches failed) or `failed` (nothing saved; also when the index is empty or a patch has no date). One active run at a time; runs stuck `running` over 15 min are closed as failed. Verified end to end on a local Postgres 16 with SSL: production build, route called with no/wrong/right secret, `sync_runs` persisted, already-running guard and stale-run cleanup; plus 12 unit tests. **Not verified**: a real fetch of callofduty.com (blocked from the sandbox) and the Vercel cron invocation itself (needs deploy, T-072).
- [ ] **T-025** Server cache policy (`src/server/cache`) — _Ingestion_
  - Acceptance: documented revalidation strategy aligned with Next cache components guidance.

## Phase 4 — Meta rankings

- [ ] **T-030** Editorial best-options list: versioned data file loaded into `meta_snapshots` + entries by the daily job — _Data_
  - Acceptance: source is `warzone-meta-editorial`; small curated set per mode; shows last updated; never presented as Activision-verified.
- [ ] **T-031** `GET /api/meta` (latest snapshot; filters by mode/region/version) — _API_
- [ ] **T-032** `features/meta` + `/meta` page with rankings and "last updated / source" — _Frontend_

## Phase 5 — Loadouts

- [ ] **T-040** Seed curated loadouts with attributed sources — _Data_
- [ ] **T-041** `GET /api/loadouts` and `GET /api/weapons/[slug]/loadouts` — _API_
- [ ] **T-042** `features/loadouts` + list/detail UI — _Frontend_

## Phase 6 — Patches and balance history

- [ ] **T-050** Ingest or curate patches and weapon balance changes — _Ingestion / Data_
- [ ] **T-051** `GET /api/patches` and per-weapon balance history — _API_
- [ ] **T-052** `features/patches` + timeline UI — _Frontend_

## Phase 7 — Comparison and favorites

- [ ] **T-060** Weapon comparison endpoint and UI — _API + Frontend_
- [ ] **T-061** Favorites in browser storage (no auth, no DB) — _Frontend_

## Phase 8 — Launch polish

- [ ] **T-070** SEO: per-page metadata, Open Graph, sitemap, robots — _Frontend_
- [ ] **T-071** Accessibility and performance pass (a11y audit, Lighthouse, cache components) — _QA + Frontend_
- [ ] **T-072** Production deploy on Vercel: env vars, migrations flow, cron — _Planner + Data_
- [ ] **T-073** Final review of disclaimers and data attribution — _QA_

---

## Backlog (unscheduled ideas)

- Authentication and synced favorites (deferred by product decision)
- Spanish translation (i18n)
- Weapon time-to-kill calculator
- Weapon stat snapshots (`weapon_stat_snapshots`): deferred until a source with permission or an API exists (TrueGameData disallows automated access)
- Ask ggranked / TrueGameData for permission or an API

## Log

- 2026-12-16 — Roadmap and agent guide created from the repository state (last commit: weapon attachments API route).
- 2026-12-16 — T-001 done: `.env.example` and README now document the `DB_*` variables the code reads.
- 2026-12-16 — T-002 done: `drizzle.config.ts` now loads `.env` + `.env.local` before validating env; ESLint migrated from FlatCompat to the native flat config of `eslint-config-next` 16 (lint was crashing); fixed `<a href="/">` → `<Link>` in `page.tsx`. Found T-006 (`packageManager`).
- 2026-12-16 — T-006 done: `packageManager` pinned to `pnpm@9.15.9`; README requirement corrected. "Next up" list refreshed (it was stale after T-001/T-002).
- 2026-12-16 — T-010 done: `GET /api/weapons/[slug]` (validator, repository `getWeaponBySlug`, service `getWeaponDetail`, route). Also verified `db:migrate` and the three seeds on a local Postgres 16 with SSL.
- 2026-12-16 — T-011 done: client layer for weapons (Zod response schemas, `apiGet` client, query keys, `useWeapons` / `useWeapon` / `useWeaponAttachments`).
- 2026-12-17 — T-012 done: `/weapons` page with URL-driven search, category filter and pagination, plus loading/empty/error states.
- 2026-12-17 — T-013 done: weapon detail page with attachments grouped by slot, source attribution and honest empty states.
- 2026-12-17 — T-020 done: data source decision note. Scope narrowed to nerfs/buffs and best options; official patch notes are the primary source; daily cron.
- 2026-12-17 — T-021 done: patch notes provider (index + patch parser, robots check, Zod-validated output) with 25 unit tests on synthetic fixtures.
- 2026-12-17 — T-022 done: patch and balance change ingestion (buff/nerf from numbers, idempotent per patch, unknown weapons reported).
- 2026-12-18 — T-024 done: daily sync job with `sync_runs` logging and a Bearer-protected Vercel cron route.
