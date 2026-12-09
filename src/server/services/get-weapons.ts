import { listWeapons } from "@/server/repositories/weapon-repository";
import type { WeaponListQuery } from "@/server/validators/weapons";

export async function getWeapons(query: WeaponListQuery) {
  const { items, total } = await listWeapons(query);

  return {
    items,
    pagination: {
      limit: query.limit,
      offset: query.offset,
      total,
      hasMore: query.offset + items.length < total,
    },
  };
}
