import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env/server";
import * as schema from "./schema";

// Supabase Transaction pooler requires prepared statements to be disabled.
// A small application-side pool prevents each serverless instance from
// opening the Postgres.js default number of connections.
const client = postgres(env.DATABASE_URL, {
  max: 1,
  prepare: false,
  ssl: "require",
});

export const db = drizzle(client, { schema });
export type Database = typeof db;
