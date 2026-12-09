import { z } from "zod";

const attachmentEffectSchema = z.object({
  value: z.number().finite(),
  unit: z.enum([
    "percent",
    "percentage_points",
    "milliseconds",
    "meters",
    "meters_per_second",
    "multiplier",
    "flat",
  ]),
  operation: z.enum(["add", "multiply", "set"]),
  note: z.string().trim().max(240).optional(),
});

export const weaponAttachmentEffectsSchema = z.record(
  z.string().regex(/^[a-z][a-z0-9_]*$/),
  attachmentEffectSchema,
);

export type WeaponAttachmentEffects = z.infer<
  typeof weaponAttachmentEffectsSchema
>;
