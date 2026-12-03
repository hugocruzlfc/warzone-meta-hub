import {
  index,
  jsonb,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  integer,
} from "drizzle-orm/pg-core";
import { dataSources } from "./data-sources";
import { weapons } from "./weapons";

export const metaSnapshots = pgTable(
  "meta_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => dataSources.id, { onDelete: "restrict" }),
    game: varchar("game", { length: 40 }).notNull().default("warzone"),
    gameVersion: varchar("game_version", { length: 80 }),
    gameMode: varchar("game_mode", { length: 60 }),
    region: varchar("region", { length: 40 }),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("meta_snapshots_source_captured_idx").on(table.sourceId, table.capturedAt),
    index("meta_snapshots_game_version_idx").on(table.game, table.gameVersion),
  ],
);

export const metaSnapshotEntries = pgTable(
  "meta_snapshot_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    snapshotId: uuid("snapshot_id")
      .notNull()
      .references(() => metaSnapshots.id, { onDelete: "cascade" }),
    weaponId: uuid("weapon_id")
      .notNull()
      .references(() => weapons.id, { onDelete: "restrict" }),
    rank: integer("rank").notNull(),
    pickRate: numeric("pick_rate", { precision: 10, scale: 6 }),
    winRate: numeric("win_rate", { precision: 10, scale: 6 }),
    killDeathRatio: numeric("kill_death_ratio", { precision: 8, scale: 4 }),
    usageCount: integer("usage_count"),
    metrics: jsonb("metrics").$type<Record<string, number | string | boolean | null>>().notNull().default({}),
  },
  (table) => [
    uniqueIndex("meta_snapshot_entries_snapshot_weapon_uidx").on(
      table.snapshotId,
      table.weaponId,
    ),
    uniqueIndex("meta_snapshot_entries_snapshot_rank_uidx").on(
      table.snapshotId,
      table.rank,
    ),
    index("meta_snapshot_entries_weapon_idx").on(table.weaponId),
  ],
);
