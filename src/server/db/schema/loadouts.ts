import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  integer,
  boolean,
} from "drizzle-orm/pg-core";
import { attachmentSlotEnum } from "./enums";
import { dataSources } from "./data-sources";
import { weapons } from "./weapons";
import { attachments } from "./attachments";

export const loadouts = pgTable(
  "loadouts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    weaponId: uuid("weapon_id")
      .notNull()
      .references(() => weapons.id, { onDelete: "cascade" }),
    sourceId: uuid("source_id").references(() => dataSources.id, {
      onDelete: "set null",
    }),
    name: varchar("name", { length: 140 }).notNull(),
    slug: varchar("slug", { length: 160 }).notNull(),
    description: text("description"),
    gameMode: varchar("game_mode", { length: 60 }),
    playstyle: varchar("playstyle", { length: 60 }),
    isFeatured: boolean("is_featured").notNull().default(false),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("loadouts_slug_uidx").on(table.slug),
    index("loadouts_weapon_idx").on(table.weaponId),
    index("loadouts_source_idx").on(table.sourceId),
    index("loadouts_featured_idx").on(table.isFeatured),
  ],
);

export const loadoutAttachments = pgTable(
  "loadout_attachments",
  {
    loadoutId: uuid("loadout_id")
      .notNull()
      .references(() => loadouts.id, { onDelete: "cascade" }),
    attachmentId: uuid("attachment_id")
      .notNull()
      .references(() => attachments.id, { onDelete: "restrict" }),
    slot: attachmentSlotEnum("slot").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    uniqueIndex("loadout_attachments_slot_uidx").on(table.loadoutId, table.slot),
    uniqueIndex("loadout_attachments_attachment_uidx").on(
      table.loadoutId,
      table.attachmentId,
    ),
    index("loadout_attachments_attachment_idx").on(table.attachmentId),
  ],
);
