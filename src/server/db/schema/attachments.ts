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
import { attachmentSlotEnum } from "./enums";
import { weapons } from "./weapons";

export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 140 }).notNull(),
    slot: attachmentSlotEnum("slot").notNull(),
    description: text("description"),
    imageUrl: text("image_url"),
    game: varchar("game", { length: 40 }).notNull().default("warzone"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("attachments_slug_uidx").on(table.slug),
    index("attachments_slot_idx").on(table.slot),
  ],
);

export const weaponAttachments = pgTable(
  "weapon_attachments",
  {
    weaponId: uuid("weapon_id")
      .notNull()
      .references(() => weapons.id, { onDelete: "cascade" }),
    attachmentId: uuid("attachment_id")
      .notNull()
      .references(() => attachments.id, { onDelete: "cascade" }),
    gameVersion: varchar("game_version", { length: 80 }),
    effects: jsonb("effects")
      .$type<Record<
        string,
        {
          value: number;
          unit: string;
          operation: "add" | "multiply" | "set";
          note?: string;
        }
      >>()
      .notNull()
      .default({}),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  },
  (table) => [
    uniqueIndex("weapon_attachments_pk").on(table.weaponId, table.attachmentId),
    index("weapon_attachments_attachment_idx").on(table.attachmentId),
    index("weapon_attachments_game_version_idx").on(table.gameVersion),
  ],
);
