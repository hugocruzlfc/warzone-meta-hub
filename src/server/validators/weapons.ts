import { z } from "zod";
import { weaponCategoryEnum } from "@/server/db/schema/enums";

export const weaponListQuerySchema = z.object({
  q: z.string().trim().min(1).max(80).optional(),
  category: z.enum(weaponCategoryEnum.enumValues).optional(),
  game: z.string().trim().min(1).max(40).default("warzone"),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});

export type WeaponListQuery = z.infer<typeof weaponListQuerySchema>;

export const weaponSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(140)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
