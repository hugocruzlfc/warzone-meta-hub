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
import { weaponCategoryEnum } from "./enums";
import { dataSources } from "./data-sources";

export const weapons = pgTable(
  "weapons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 140 }).notNull(),
    category: weaponCategoryEnum("category").notNull(),
    game: varchar("game", { length: 40 }).notNull().default("warzone"),
    gameVersion: varchar("game_version", { length: 80 }),
    description: text("description"),
    imageUrl: text("image_url"),
    isActive: varchar("is_active", { length: 5 }).notNull().default("true"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("weapons_slug_uidx").on(table.slug),
    index("weapons_category_idx").on(table.category),
    index("weapons_game_version_idx").on(table.game, table.gameVersion),
  ],
);

export const weaponExternalIds = pgTable(
  "weapon_external_ids",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    weaponId: uuid("weapon_id")
      .notNull()
      .references(() => weapons.id, { onDelete: "cascade" }),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => dataSources.id, { onDelete: "restrict" }),
    externalId: varchar("external_id", { length: 160 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("weapon_external_ids_source_external_uidx").on(
      table.sourceId,
      table.externalId,
    ),
    uniqueIndex("weapon_external_ids_weapon_source_uidx").on(
      table.weaponId,
      table.sourceId,
    ),
    index("weapon_external_ids_weapon_idx").on(table.weaponId),
  ],
);

export const weaponStatSnapshots = pgTable(
  "weapon_stat_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    weaponId: uuid("weapon_id")
      .notNull()
      .references(() => weapons.id, { onDelete: "cascade" }),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => dataSources.id, { onDelete: "restrict" }),
    gameVersion: varchar("game_version", { length: 80 }),
    metricSchemaVersion: varchar("metric_schema_version", { length: 30 })
      .notNull()
      .default("1"),
    metrics: jsonb("metrics").$type<Record<string, number | string | boolean | null>>().notNull(),
    rawPayload: jsonb("raw_payload").$type<Record<string, unknown>>(),
    observedAt: timestamp("observed_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("weapon_stats_weapon_observed_idx").on(table.weaponId, table.observedAt),
    index("weapon_stats_source_observed_idx").on(table.sourceId, table.observedAt),
    index("weapon_stats_game_version_idx").on(table.gameVersion),
  ],
);
