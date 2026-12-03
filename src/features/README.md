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
