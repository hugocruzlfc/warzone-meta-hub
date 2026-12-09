# Warzone Meta

An independent Warzone companion for exploring weapon meta, loadouts, statistics, comparisons and balance updates.

## Tech stack

- Next.js App Router, React and TypeScript
- Tailwind CSS and shadcn/ui
- TanStack Query for client-side server state
- Zod for runtime validation
- Supabase PostgreSQL with Drizzle ORM
- Vercel for deployment and scheduled jobs

## Getting started

### Requirements

- Node.js 22+
- pnpm 12+

### Install dependencies

```bash
pnpm install
```

### Configure environment

Copy `.env.example` to `.env.local` and configure the Supabase PostgreSQL connections:

- `DATABASE_URL`: Transaction pooler URL (port `6543`) for the Next.js runtime.
- `DATABASE_DIRECT_URL`: optional Direct or Session pooler URL (port `5432`) for Drizzle migrations.

The database is not required to run the initial landing page. It will be needed when database-backed features are introduced.

### Run locally

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start the production server |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Run TypeScript checks |
| `pnpm db:generate` | Generate Drizzle migrations |
| `pnpm db:migrate` | Apply Drizzle migrations |
| `pnpm db:studio` | Open Drizzle Studio |
| `pnpm db:seed` | Seed reference data sources |\n| `pnpm db:seed:weapons` | Seed the verified Modern Warfare 4 Warzone weapon catalog |

## Project structure

- `src/app`: routes, layouts and API route handlers
- `src/features`: feature-oriented UI, queries and client API functions
- `src/components`: shared and UI components
- `src/lib`: browser-safe utilities and query configuration
- `src/server`: providers, application services, repositories and database

## Product principles

- External data providers are accessed on the server, never directly from UI components.
- External payloads are validated and normalized before entering the application domain.
- Provider-specific details stay behind adapters.
- Data should retain its source and last-updated metadata.
- Local favorites are the initial persistence strategy; authentication is intentionally deferred.

## Disclaimer

Warzone Meta is an independent community project and is not affiliated with or endorsed by Activision.
