import { and, asc, count, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { dataSources, weapons } from "@/server/db/schema";
import type { WeaponListQuery } from "@/server/validators/weapons";

export async function listWeapons(query: WeaponListQuery) {
  const conditions = [
    eq(weapons.game, query.game),
    eq(weapons.isActive, true),
  ];

  if (query.category) {
    conditions.push(eq(weapons.category, query.category));
  }

  if (query.q) {
    const searchPattern = `%${query.q}%`;
    conditions.push(
      or(
        ilike(weapons.name, searchPattern),
        ilike(weapons.slug, searchPattern),
      )!,
    );
  }

  const where = and(...conditions);

  const [items, countResult] = await Promise.all([
    db
      .select()
      .from(weapons)
      .where(where)
      .orderBy(asc(weapons.name))
      .limit(query.limit)
      .offset(query.offset),
    db.select({ total: count() }).from(weapons).where(where),
  ]);

  return {
    items,
    total: countResult[0]?.total ?? 0,
  };
}

export async function getWeaponBySlug(slug: string) {
  const [weapon] = await db
    .select({
      id: weapons.id,
      name: weapons.name,
      slug: weapons.slug,
      category: weapons.category,
      game: weapons.game,
      gameVersion: weapons.gameVersion,
      description: weapons.description,
      imageUrl: weapons.imageUrl,
      metadata: weapons.metadata,
      updatedAt: weapons.updatedAt,
      source: {
        name: dataSources.name,
        slug: dataSources.slug,
        websiteUrl: dataSources.websiteUrl,
        attributionText: dataSources.attributionText,
      },
    })
    .from(weapons)
    .leftJoin(
      dataSources,
      eq(dataSources.slug, sql<string>`${weapons.metadata}->>'sourceSlug'`),
    )
    .where(
      and(
        eq(weapons.slug, slug),
        eq(weapons.game, "warzone"),
        eq(weapons.isActive, true),
      ),
    )
    .limit(1);

  return weapon ?? null;
}
