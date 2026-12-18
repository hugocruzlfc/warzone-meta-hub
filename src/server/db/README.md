# Database schema

Warzone Meta uses Supabase PostgreSQL through Drizzle ORM. The schema is split by domain under `schema/` and re-exported from `schema/index.ts`.

## Domains

- **Weapons:** canonical weapon catalog, provider identifiers and historical stat snapshots.
- **Attachments:** attachment catalog, weapon compatibility and weapon-specific effects.
- **Loadouts:** curated builds and their attachment slots.
- **Meta:** source-specific snapshots and ranked weapon entries.
- **Patches:** game updates and weapon balance changes.
- **Data sources:** provider metadata and synchronization runs.

## Connection configuration

The runtime client uses the repository's existing `DB_*` environment configuration. Do not replace it with a separate connection-variable convention.

## Data principles

- A weapon is independent from its statistics.
- Statistics and meta rankings are historical snapshots; ingestion should append observations instead of overwriting history.
- Every provider-owned record references `data_sources`.
- Provider-specific metrics are stored as JSONB, validated and normalized by the application before persistence.
- Attachment effects belong to the weapon-attachment compatibility record because an effect may vary by weapon and game version.
- Modern Warfare 4 attachment slots follow Activision's weapon sheets (`trigger_action`, `cylinder` and `fire_mods` included). Legacy/general-purpose enum values are retained for compatibility but should not be seeded as MW4 slots unless the game data supports them.
- An empty attachment `effects` object means no verified numeric effects are currently available; it must not be interpreted as zero impact.
- `raw_payload` is optional and should only be retained when useful and permitted by the provider's terms.
- Decimal rates are stored as PostgreSQL numeric values. Drizzle returns numeric columns as strings by default to avoid floating-point precision loss.
- Personal favorites are intentionally not stored in PostgreSQL yet; the first implementation uses browser storage.

## Seed reference data

Seed the official Activision source, CODMunity as a community source, and the project's editorial catalog source. Community data is explicitly attributed and must not be presented as Activision-verified. The script is idempotent and can be safely rerun:

```bash
pnpm db:seed
```

It reads the existing `DB_*` environment configuration from `.env.local` or `.env`. It only registers the sources; it does not create weapons, statistics, attachments, or loadouts.

Seed the Modern Warfare 4 weapon catalog available in Warzone Season 1:

```bash
pnpm db:seed:weapons
```

Run `pnpm db:seed` first. The weapon seed is idempotent, records source URLs in each weapon's metadata, and does not create weapon statistics, attachments, or loadouts.

## Migrations

After changing the Drizzle schema, generate and review a migration:

```bash
pnpm db:generate
```

Apply the reviewed migration to the configured Supabase database:

```bash
pnpm db:migrate
```

Do not edit or reapply the already-applied initial migration. Review generated SQL before applying it to a shared or production database.

Seed the initial M4 attachment compatibility sample from CODMunity's community-reported Warzone loadout:

```bash
pnpm db:seed:attachments
```

Run `pnpm db:seed` and `pnpm db:seed:weapons` first. The initial attachment seed adds five standard M4 attachments and their compatibility records. It stores empty `effects` objects until numeric effects are separately validated; empty effects do not mean zero impact. The Apex attachment is excluded because it is not a standard attachment slot in the current schema.

## Balance changes (`patches`, `weapon_balance_changes`)

Written by the patch notes ingestion (`src/server/jobs/patch-notes`), never by seeds.

- `patches.slug` is the last segment of the official patch URL. Re-ingesting a patch updates it in place.
- `weapon_balance_changes` rows are **replaced per patch** in one transaction, so the same patch always produces the same rows (no unique constraint needed).
- Weapons are matched by `slugify(name)` inside the game. Unknown weapons are reported in the run result and **never created**.
- `change_type` is one of:
  - `buff` / `nerf`: every changed stat was understood (see `stat-polarity.ts`) and all point the same way.
  - `mixed`: at least one certain buff and one certain nerf.
  - `adjusted`: something changed that cannot be classified from numbers (unknown stat, or text-only adjustments). Never guessed.
- `before_value` / `after_value` hold `{ releaseDate: "YYYY-MM-DD" | null, stats: [{ group, stat, raw, value, unit, effect? }] }`. Only changed stats are stored; `effect` (`buff` | `nerf` | `unknown`) is on the `after` side.
- `description` is generated from the numbers (`Min Damage 26 → 28`). Free-text lines from the patch notes are not copied; `sourceUrl` links to the original.
