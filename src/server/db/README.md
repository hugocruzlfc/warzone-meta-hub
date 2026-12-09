# Database schema

Warzone Meta uses Supabase PostgreSQL through Drizzle ORM. The schema is split by domain under `schema/` and re-exported from `schema/index.ts`.

## Domains

- **Weapons:** canonical weapon catalog, provider identifiers and historical stat snapshots.
- **Attachments:** attachment catalog and weapon compatibility.
- **Loadouts:** curated builds and their attachment slots.
- **Meta:** source-specific snapshots and ranked weapon entries.
- **Patches:** game updates and weapon balance changes.
- **Data sources:** provider metadata and synchronization runs.

## Connection configuration

- `DATABASE_URL`: application runtime connection. For Vercel/serverless, use Supabase's Transaction pooler URL (port `6543`).
- `DATABASE_DIRECT_URL`: optional migration connection. Prefer Supabase's Direct connection or Session pooler URL (port `5432`).

The runtime client uses a one-connection application pool, disables prepared statements, and requires SSL. This is compatible with Supabase's shared Transaction pooler.

Drizzle Kit loads `.env.local` and `.env` through Next's environment loader. It prefers `DATABASE_DIRECT_URL` for migrations and falls back to `DATABASE_URL`.

## Data principles

- A weapon is independent from its statistics.
- Statistics and meta rankings are historical snapshots; ingestion should append observations instead of overwriting history.
- Every provider-owned record references `data_sources`.
- Provider-specific metrics are stored as JSONB, validated and normalized by the application before persistence.
- `raw_payload` is optional and should only be retained when useful and permitted by the provider's terms.
- Decimal rates are stored as PostgreSQL numeric values. Drizzle returns numeric columns as strings by default to avoid floating-point precision loss.
- Personal favorites are intentionally not stored in PostgreSQL yet; the first implementation uses browser storage.

## Seed reference data

Seed the official Activision source and the project's editorial catalog source. The script is idempotent and can be safely rerun:

```bash
pnpm db:seed
```

It reads the existing `DB_*` environment configuration from `.env.local` or `.env`. It only registers the sources; it does not create weapons or statistics.\n\nSeed the verified Modern Warfare 4 weapon catalog available in Warzone Season 1 (37 entries, including Season 1 additions):\n\n```bash\npnpm db:seed:weapons\n```\n\nRun `pnpm db:seed` first. The weapon seed is idempotent, records official Activision source URLs in each weapon's metadata, and does not create weapon statistics, attachments, or loadouts. Its catalog scope is the Modern Warfare 4 arsenal; legacy weapons are not included yet.

## Migrations

Generate migrations from the schema:

```bash
pnpm db:generate
```

Apply them to the configured Supabase database:

```bash
pnpm db:migrate
```

Review generated SQL before applying it to a shared or production database.
