<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Warzone Meta Hub — Agent Guide

Independent Warzone companion: weapon meta, loadouts, stats, comparisons and balance updates.
Stack: Next.js (App Router) · React 19 · TypeScript · Tailwind 4 + shadcn/ui · TanStack Query · Zod · Supabase Postgres + Drizzle · pnpm · Vercel.

This file is the **entry point for every agent**. Read it fully, then read `ROADMAP.md` to find your task.

## 1. How to start a session

1. Read this file and `ROADMAP.md` (section **Next up**).
2. Pick the task the user named, or the first unblocked task in **Next up**.
3. Identify the owning agent in the **Agent catalog** below and work within its scope.
4. Read the skills listed for that agent (`.agents/skills/<name>/SKILL.md`) before writing code.
5. Implement, validate (section 6), then update `ROADMAP.md` (section 7).

One task per session unless the user asks otherwise. Do not start tasks that are not in the roadmap; propose them instead.

## 2. Agent catalog

Agents are **roles**, not separate processes: one assistant can play several roles in sequence, but should stay inside the role's scope for a given task.

| Agent         | Owns (paths)                                                                       | Responsibility                                                                 | Skills to read first                                                 |
| ------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| **Planner**   | `ROADMAP.md`, `AGENTS.md`                                                          | Pick/split tasks, keep roadmap accurate, flag blockers and scope creep         | —                                                                    |
| **Data**      | `src/server/db/**`, `scripts/**`, `drizzle.config.ts`                              | Schema, migrations, seeds, data integrity and provenance                       | `supabase`, `supabase-postgres-best-practices`                       |
| **Ingestion** | `src/server/providers/**`, `src/server/jobs/**`, `src/server/cache/**`             | Provider adapters, payload validation/normalization, sync jobs, caching policy | `supabase-postgres-best-practices`, `next-cache-components-adoption` |
| **API**       | `src/app/api/**`, `src/server/{repositories,services,validators}/**`               | Route handlers, queries, use cases, Zod validation, error contract             | `supabase-postgres-best-practices`                                   |
| **Frontend**  | `src/app/**` (pages/layouts), `src/features/**`, `src/components/**`, `src/lib/**` | Pages, feature modules, query hooks, UI, accessibility                         | `shadcn`, `modern-web-guidance`, `next-cache-components-*`           |
| **QA/Review** | tests, CI config, any diff                                                         | Run checks, review against the rules in this file, add tests                   | —                                                                    |

**Routing rule:** a task touching several layers is split by the Planner into one subtask per agent, in this order: Data → Ingestion → API → Frontend → QA. An agent must not edit another agent's paths; if it needs a change there, it records a note in the task and hands off.

## 3. Architecture and dependency rules

```
UI (src/app pages, src/features, src/components)
   └─ fetches via HTTP ──▶ src/app/api/** (route handlers)
                              └─▶ src/server/services      (use cases, response shaping)
                                     └─▶ src/server/repositories (Drizzle queries)
                                            └─▶ src/server/db (client + schema)
src/server/providers ──▶ validated + normalized ──▶ repositories   (ingestion only)
```

- `src/server/**` is **server-only**. Never import it from a Client Component.
- External providers are accessed on the server, never from UI. Provider-specific details stay behind adapters.
- External payloads are validated with Zod and mapped to application-owned types before reaching services or UI.
- Feature modules (`src/features/<name>`) own their UI, client API functions, query keys/hooks and types. Cross-feature primitives go in `src/components` or `src/lib`.
- Planned feature modules: `meta`, `weapons`, `loadouts`, `comparison`, `patches`, `favorites`.
- Feature module layout: `schemas.ts` → `api.ts` → `queries.ts` → `hooks.ts` (+ `components/`). Reference: `src/features/weapons`. Response types come from Zod schemas on the client, never from `src/server`.
- Constants needed by both client and server (e.g. weapon categories in `src/lib/weapons.ts`) live in `src/lib` and are imported by the DB enums, so there is one source of truth.

## 4. Code conventions (follow existing patterns)

- **Route handlers** (see `src/app/api/weapons/route.ts`): validate input with a Zod schema from `src/server/validators`, call a service, never query the DB directly.
  - Error body: `{ error: { code, message, details? } }` with codes like `INVALID_QUERY`, `WEAPON_NOT_FOUND`, `WEAPONS_FETCH_FAILED`.
  - Status: 400 invalid input, 404 not found, 500 unexpected (log with `console.error("[METHOD /path] message", error)`).
  - Public read endpoints send `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` unless a task says otherwise.
  - In Next 16, `params` is a `Promise` — await it.
- **Repositories** return plain query results; **services** shape the API response (e.g. pagination `{ limit, offset, total, hasMore }`).
- **Validators** live in `src/server/validators/<domain>.ts` and export both the schema and its inferred type.
- Use the `@/` alias for imports from `src`. Prefer shadcn/ui components and Tailwind tokens (`bg-card`, `text-muted-foreground`, `border-border`).
- Keep the app dark-theme-first (`<html class="dark">`) and accessible (semantic HTML, `aria-hidden` on decorative icons).

## 5. Data rules (non-negotiable)

- Statistics and meta rankings are **historical snapshots**: append, never overwrite history.
- Every provider-owned record references `data_sources`; show source and last-updated metadata in the UI.
- Community data (e.g. CODMunity) is attributed as community data and never presented as Activision-verified.
- An empty attachment `effects` object means **no verified effects**, not zero impact.
- MW4 attachment slots follow Activision's weapon sheets. Do not seed legacy enum values as MW4 slots unless the game data supports them.
- Numeric columns come back from Drizzle as strings; convert deliberately at the service layer.
- Personal favorites are **not** stored in Postgres; use browser storage. Authentication is deferred.
- **Migrations:** run `pnpm db:generate`, review the SQL, then `pnpm db:migrate`. Never edit or re-apply an applied migration.
- **Seeds** must stay idempotent. Run order: `db:seed` → `db:seed:weapons` → `db:seed:attachments`.
- **Env:** the runtime reads `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (see `src/lib/env/server.ts`). Do not introduce a different connection-variable convention. Never commit secrets or `.env*` files other than `.env.example`.

## 6. Validation (run before declaring a task done)

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build      # for changes touching routes, pages, config or schema
```

Database changes additionally require a reviewed migration and a successful idempotent re-run of the affected seed. If a check cannot be run (no DB access, no network), say so explicitly instead of claiming success.

## 7. Definition of done and roadmap upkeep

A task is done when:

1. Acceptance criteria in `ROADMAP.md` are met.
2. Validation (section 6) passes, or gaps are stated.
3. Docs are updated if behavior or commands changed (`README.md`, `src/server/db/README.md`, this file).
4. `ROADMAP.md` is updated: tick the task, move the next one into **Next up**, and add a line to the **Log**.
5. The change is a small, focused commit using Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).

If you discover work that is not in the roadmap, add it under **Backlog** with a proposed ID instead of doing it silently.

## 8. Things agents must not do

- Scrape or call a provider without checking its terms; record the terms URL in `data_sources`.
- Invent weapon stats, attachment effects or meta numbers. If unverified, leave empty and mark the source.
- Remove or hand-edit the `BEGIN/END` blocks at the top of this file.
- Expand scope (auth, accounts, payments, new games) without a roadmap entry approved by the user.
- Edit `.agents/skills/**` or `skills-lock.json` by hand; they are managed by the skills tooling.
