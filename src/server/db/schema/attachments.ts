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
  },
  (table) => [
    uniqueIndex("weapon_attachments_pk").on(table.weaponId, table.attachmentId),
    index("weapon_attachments_attachment_idx").on(table.attachmentId),
  ],
);
