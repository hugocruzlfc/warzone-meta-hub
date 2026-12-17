import { weaponCategories, type WeaponCategory } from "@/lib/weapons";

export const WEAPONS_PAGE_SIZE = 24;

export type WeaponsFilters = {
  q: string;
  category: WeaponCategory | "";
  page: number;
};

/** Read and sanitize the URL state; invalid values fall back to defaults. */
export function parseWeaponsFilters(params: URLSearchParams): WeaponsFilters {
  const q = (params.get("q") ?? "").trim().slice(0, 80);
  const rawCategory = params.get("category");
  const category = (weaponCategories as readonly string[]).includes(
    rawCategory ?? "",
  )
    ? (rawCategory as WeaponCategory)
    : "";
  const page = Math.min(Math.max(Number.parseInt(params.get("page") ?? "1", 10) || 1, 1), 400);

  return { q, category, page };
}

/** Build the query string for a filter state, omitting defaults. */
export function buildWeaponsQueryString(filters: WeaponsFilters) {
  const params = new URLSearchParams();

  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.page > 1) params.set("page", String(filters.page));

  return params.toString();
}
