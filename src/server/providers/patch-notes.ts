import { weaponCategories } from "@/lib/weapons";
import { z } from "zod";

// Provider-neutral domain types for patch notes. Adapters validate external
// payloads and return these; services and repositories never see raw HTML.

export const statValueSchema = z.object({
  raw: z.string(),
  value: z.number().nullable(),
  unit: z.string().nullable(),
});

/** Direction of the number only. Whether "up" is a buff or a nerf depends on the stat (T-022). */
export const changeDirectionSchema = z.enum(["up", "down", "none", "unknown"]);

export const statChangeSchema = z.object({
  group: z.string(),
  stat: z.string(),
  before: statValueSchema,
  after: statValueSchema,
  direction: changeDirectionSchema,
  reportedChange: z.string().nullable(),
});

export const attachmentChangeSchema = z.object({
  attachment: z.string().nullable(),
  notes: z.array(z.string()).min(1),
});

export const weaponAdjustmentSchema = z.object({
  weaponName: z.string().min(1),
  categoryLabel: z.string().nullable(),
  category: z.enum(weaponCategories).nullable(),
  releaseDate: z.iso.date().nullable(),
  statChanges: z.array(statChangeSchema),
  notes: z.array(z.string()),
  attachmentChanges: z.array(attachmentChangeSchema),
});

export const patchListItemSchema = z.object({
  url: z.url(),
  title: z.string().min(1),
  publishedAt: z.iso.date().nullable(),
});

export const parsedPatchSchema = z.object({
  url: z.url(),
  title: z.string().min(1),
  publishedAt: z.iso.date().nullable(),
  author: z.string().nullable(),
  /** Changes that apply to every weapon of the game (for example, recoil tuning). */
  generalWeaponNotes: z.array(z.string()),
  adjustments: z.array(weaponAdjustmentSchema),
  /** Anything the parser could not interpret. Recorded in `sync_runs` by the sync job. */
  warnings: z.array(z.string()),
});

export type StatValue = z.infer<typeof statValueSchema>;
export type ChangeDirection = z.infer<typeof changeDirectionSchema>;
export type StatChange = z.infer<typeof statChangeSchema>;
export type AttachmentChange = z.infer<typeof attachmentChangeSchema>;
export type WeaponAdjustment = z.infer<typeof weaponAdjustmentSchema>;
export type PatchListItem = z.infer<typeof patchListItemSchema>;
export type ParsedPatch = z.infer<typeof parsedPatchSchema>;

export interface PatchNotesProvider {
  /** Slug of the `data_sources` row this provider's data belongs to. */
  readonly sourceSlug: string;
  listPatches(): Promise<PatchListItem[]>;
  fetchPatch(url: string): Promise<ParsedPatch>;
}
