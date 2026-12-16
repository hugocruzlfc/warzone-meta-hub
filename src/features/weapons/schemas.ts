import { z } from "zod";
import { weaponCategories } from "@/lib/weapons";

// These schemas describe the JSON the weapon API routes return (dates arrive as
// strings). Unknown fields are ignored, so server-only columns never leak into
// client types.

const dataSourceSchema = z.object({
  name: z.string(),
  slug: z.string(),
  websiteUrl: z.string().nullable(),
  attributionText: z.string().nullable(),
});

export const weaponSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  category: z.enum(weaponCategories),
  game: z.string(),
  gameVersion: z.string().nullable(),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  updatedAt: z.string(),
});

// GET /api/weapons
export const weaponListResponseSchema = z.object({
  items: z.array(weaponSchema),
  pagination: z.object({
    limit: z.number().int(),
    offset: z.number().int(),
    total: z.number().int(),
    hasMore: z.boolean(),
  }),
});

// GET /api/weapons/[slug]
export const weaponDetailResponseSchema = z.object({
  weapon: weaponSchema,
  source: dataSourceSchema.nullable(),
  verification: z.object({
    verifiedAt: z.string().nullable(),
    sourceUrls: z.array(z.string()),
  }),
});

// GET /api/weapons/[slug]/attachments
// An empty `effects` object means "no verified effects", never "zero impact".
const attachmentEffectSchema = z.object({
  value: z.number(),
  unit: z.string(),
  operation: z.enum(["add", "multiply", "set"]),
  note: z.string().optional(),
});

export const weaponAttachmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  slot: z.string(),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  game: z.string(),
  gameVersion: z.string().nullable(),
  effects: z.record(z.string(), attachmentEffectSchema),
  source: dataSourceSchema.nullable(),
});

export const weaponAttachmentsResponseSchema = z.object({
  weapon: weaponSchema.pick({
    id: true,
    name: true,
    slug: true,
    category: true,
    game: true,
    gameVersion: true,
  }),
  attachments: z.array(weaponAttachmentSchema),
  total: z.number().int(),
});

export type Weapon = z.infer<typeof weaponSchema>;
export type WeaponListResponse = z.infer<typeof weaponListResponseSchema>;
export type WeaponDetailResponse = z.infer<typeof weaponDetailResponseSchema>;
export type WeaponAttachment = z.infer<typeof weaponAttachmentSchema>;
export type WeaponAttachmentsResponse = z.infer<
  typeof weaponAttachmentsResponseSchema
>;
