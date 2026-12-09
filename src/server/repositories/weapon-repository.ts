import { and, asc, count, eq, ilike, or } from "drizzle-orm";
import { db } from "@/server/db";
import { weapons } from "@/server/db/schema";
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
