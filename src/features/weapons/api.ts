import { apiGet } from "@/lib/api/client";
import type { WeaponCategory } from "@/lib/weapons";
import {
  weaponAttachmentsResponseSchema,
  weaponDetailResponseSchema,
  weaponListResponseSchema,
} from "./schemas";

export type WeaponListParams = {
  q?: string;
  category?: WeaponCategory;
  limit?: number;
  offset?: number;
};

type RequestOptions = { signal?: AbortSignal };

export function fetchWeapons(
  params: WeaponListParams = {},
  options?: RequestOptions,
) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  }

  const query = searchParams.toString();

  return apiGet(
    `/api/weapons${query ? `?${query}` : ""}`,
    weaponListResponseSchema,
    options,
  );
}

export function fetchWeapon(slug: string, options?: RequestOptions) {
  return apiGet(
    `/api/weapons/${encodeURIComponent(slug)}`,
    weaponDetailResponseSchema,
    options,
  );
}

export function fetchWeaponAttachments(
  slug: string,
  options?: RequestOptions,
) {
  return apiGet(
    `/api/weapons/${encodeURIComponent(slug)}/attachments`,
    weaponAttachmentsResponseSchema,
    options,
  );
}
