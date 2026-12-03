import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema/index.ts",
  out: "./src/server/db/migrations",
  dbCredentials: {
    // drizzle-kit generate is local and does not connect to this fallback.
    // Set DATABASE_URL before running db:migrate or db:studio.
    url:
      process.env.DATABASE_URL ??
      "postgresql://postgres:postgres@localhost:5432/warzone_meta",
  },
  strict: true,
  verbose: true,
});
