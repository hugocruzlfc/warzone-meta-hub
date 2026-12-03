# Database schema

Warzone Meta uses PostgreSQL through Drizzle ORM. The schema is split by domain under `schema/` and re-exported from `schema/index.ts`.

## Domains

- **Weapons:** canonical weapon catalog, provider identifiers and historical stat snapshots.
- **Attachments:** attachment catalog and weapon compatibility.
- **Loadouts:** curated builds and their attachment slots.
- **Meta:** source-specific snapshots and ranked weapon entries.
- **Patches:** game updates and weapon balance changes.
- **Data sources:** provider metadata and synchronization runs.

## Data principles

- A weapon is independent from its statistics.
- Statistics and meta rankings are historical snapshots; ingestion should append observations instead of overwriting history.
- Every provider-owned record references `data_sources`.
- Provider-specific metrics are stored as JSONB, validated and normalized by the application before persistence.
- `raw_payload` is optional and should only be retained when useful and permitted by the provider's terms.
- Decimal rates are stored as PostgreSQL numeric values. Drizzle returns numeric columns as strings by default to avoid floating-point precision loss.
- Personal favorites are intentionally not stored in PostgreSQL yet; the first implementation uses browser storage.

## Migrations

Set `DATABASE_URL` in the environment before running migrations:

```bash
pnpm db:generate
pnpm db:migrate
```

Schema generation does not require a live database connection. Applying migrations requires a reachable PostgreSQL database.
