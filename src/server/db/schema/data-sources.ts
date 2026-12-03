import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { syncStatusEnum } from "./enums";

export const dataSources = pgTable(
  "data_sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 80 }).notNull(),
    websiteUrl: text("website_url"),
    attributionText: text("attribution_text"),
    termsUrl: text("terms_url"),
    isActive: varchar("is_active", { length: 5 }).notNull().default("true"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("data_sources_slug_uidx").on(table.slug),
  ],
);

export const syncRuns = pgTable(
  "sync_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => dataSources.id, { onDelete: "restrict" }),
    status: syncStatusEnum("status").notNull().default("running"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    recordsRead: varchar("records_read", { length: 20 }).notNull().default("0"),
    recordsCreated: varchar("records_created", { length: 20 }).notNull().default("0"),
    recordsUpdated: varchar("records_updated", { length: 20 }).notNull().default("0"),
    errorMessage: text("error_message"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  },
  (table) => [
    index("sync_runs_source_started_idx").on(table.sourceId, table.startedAt),
    index("sync_runs_status_idx").on(table.status),
  ],
);
