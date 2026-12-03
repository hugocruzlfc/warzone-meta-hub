# Server architecture

Server-only code lives here. Do not import modules from this directory into Client Components.

- `providers/`: external data-source adapters
- `services/`: application use cases and business rules
- `repositories/`: persistence abstractions and implementations
- `db/`: Drizzle client, schema and migrations
- `cache/`: server-side caching policies
- `jobs/`: scheduled synchronization tasks

External payloads must be validated at provider boundaries and mapped into application-owned domain types before reaching the UI.
