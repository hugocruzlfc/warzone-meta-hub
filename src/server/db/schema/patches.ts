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
import { patchTypeEnum } from "./enums";
import { weapons } from "./weapons";

export const patches = pgTable(
  "patches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 160 }).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    version: varchar("version", { length: 80 }),
    type: patchTypeEnum("type").notNull(),
    summary: text("summary"),
    sourceUrl: text("source_url"),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("patches_slug_uidx").on(table.slug),
    index("patches_published_at_idx").on(table.publishedAt),
    index("patches_version_idx").on(table.version),
  ],
);

export const weaponBalanceChanges = pgTable(
  "weapon_balance_changes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    patchId: uuid("patch_id")
      .notNull()
      .references(() => patches.id, { onDelete: "cascade" }),
    weaponId: uuid("weapon_id")
      .notNull()
      .references(() => weapons.id, { onDelete: "restrict" }),
    changeType: varchar("change_type", { length: 60 }).notNull(),
    description: text("description").notNull(),
    beforeValue: jsonb("before_value").$type<unknown>(),
    afterValue: jsonb("after_value").$type<unknown>(),
    sourceUrl: text("source_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("weapon_balance_changes_patch_idx").on(table.patchId),
    index("weapon_balance_changes_weapon_idx").on(table.weaponId),
  ],
);
