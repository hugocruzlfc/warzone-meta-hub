import { queryOptions } from "@tanstack/react-query";
import {
  fetchWeapon,
  fetchWeaponAttachments,
  fetchWeapons,
  type WeaponListParams,
} from "./api";

// Hierarchical keys: invalidating `weaponKeys.all` refreshes everything weapon
// related, `weaponKeys.detail(slug)` refreshes a weapon and its attachments.
export const weaponKeys = {
  all: ["weapons"] as const,
  lists: () => [...weaponKeys.all, "list"] as const,
  list: (params: WeaponListParams) => [...weaponKeys.lists(), params] as const,
  details: () => [...weaponKeys.all, "detail"] as const,
  detail: (slug: string) => [...weaponKeys.details(), slug] as const,
  attachments: (slug: string) =>
    [...weaponKeys.detail(slug), "attachments"] as const,
};

export const weaponListQuery = (params: WeaponListParams = {}) =>
  queryOptions({
    queryKey: weaponKeys.list(params),
    queryFn: ({ signal }) => fetchWeapons(params, { signal }),
  });

export const weaponDetailQuery = (slug: string) =>
  queryOptions({
    queryKey: weaponKeys.detail(slug),
    queryFn: ({ signal }) => fetchWeapon(slug, { signal }),
  });

export const weaponAttachmentsQuery = (slug: string) =>
  queryOptions({
    queryKey: weaponKeys.attachments(slug),
    queryFn: ({ signal }) => fetchWeaponAttachments(slug, { signal }),
  });
