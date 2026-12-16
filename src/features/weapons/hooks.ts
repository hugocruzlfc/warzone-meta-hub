"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { WeaponListParams } from "./api";
import {
  weaponAttachmentsQuery,
  weaponDetailQuery,
  weaponListQuery,
} from "./queries";

export function useWeapons(params: WeaponListParams = {}) {
  return useQuery({
    ...weaponListQuery(params),
    // Keep showing the previous page while the next filter/page loads.
    placeholderData: keepPreviousData,
  });
}

export function useWeapon(slug: string) {
  return useQuery(weaponDetailQuery(slug));
}

export function useWeaponAttachments(slug: string) {
  return useQuery(weaponAttachmentsQuery(slug));
}
