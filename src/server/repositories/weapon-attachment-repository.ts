import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import {
  attachments,
  dataSources,
  weaponAttachments,
  weapons,
} from "@/server/db/schema";

export async function getWeaponAttachmentsBySlug(slug: string) {
  const [weapon] = await db
    .select({
      id: weapons.id,
      name: weapons.name,
      slug: weapons.slug,
      category: weapons.category,
      game: weapons.game,
      gameVersion: weapons.gameVersion,
    })
    .from(weapons)
    .where(
      and(
        eq(weapons.slug, slug),
        eq(weapons.game, "warzone"),
        eq(weapons.isActive, true),
      ),
    )
    .limit(1);

  if (!weapon) {
    return null;
  }

  const items = await db
    .select({
      id: attachments.id,
      name: attachments.name,
      slug: attachments.slug,
      slot: attachments.slot,
      description: attachments.description,
      imageUrl: attachments.imageUrl,
      game: attachments.game,
      gameVersion: weaponAttachments.gameVersion,
      effects: weaponAttachments.effects,
      metadata: weaponAttachments.metadata,
      source: {
        name: dataSources.name,
        slug: dataSources.slug,
        websiteUrl: dataSources.websiteUrl,
        attributionText: dataSources.attributionText,
      },
    })
    .from(weaponAttachments)
    .innerJoin(
      attachments,
      eq(weaponAttachments.attachmentId, attachments.id),
    )
    .leftJoin(
      dataSources,
      eq(
        dataSources.slug,
        sql<string>`${weaponAttachments.metadata}->>'sourceSlug'`,
      ),
    )
    .where(
      and(
        eq(weaponAttachments.weaponId, weapon.id),
        eq(attachments.game, weapon.game),
      ),
    )
    .orderBy(asc(attachments.slot), asc(attachments.name));

  return {
    weapon,
    attachments: items,
  };
}
