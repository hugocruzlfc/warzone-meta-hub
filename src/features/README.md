# Feature modules

Each product feature owns its UI, client API functions, query definitions, hooks and feature-specific types.

Planned modules:

- `meta`: current meta overview and rankings
- `weapons`: weapon catalog and weapon details
- `loadouts`: weapon builds and attachments
- `comparison`: weapon and build comparisons
- `patches`: patch notes and balance history
- `favorites`: locally persisted user favorites

Keep cross-feature primitives in `src/components` or `src/lib`. Keep server-only business logic and provider integrations in `src/server`.

## Module layout

Each feature follows the same files (see `src/features/weapons` as the reference):

- `schemas.ts`: Zod schemas of the API responses; types are inferred from them (`z.infer`). They describe the JSON on the wire (dates are strings), so do not import types from `src/server`.
- `api.ts`: typed fetch functions built on `apiGet` from `@/lib/api/client`.
- `queries.ts`: query key factory and `queryOptions` (usable for prefetching and in hooks).
- `hooks.ts`: `"use client"` hooks wrapping the queries.
- `components/`: feature-specific UI.

Import from the specific file; do not add barrel `index.ts` files that mix client hooks with other code.
