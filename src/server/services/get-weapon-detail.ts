import { z } from "zod";
import { getWeaponBySlug } from "@/server/repositories/weapon-repository";

// `weapons.metadata` is a free-form JSONB column, so it is validated before any
// of it reaches the API response. Invalid or missing values fall back to empty.
const weaponMetadataSchema = z.object({
  verifiedAt: z.string().optional(),
  sourceUrls: z.array(z.url()).default([]),
});

export async function getWeaponDetail(slug: string) {
  const row = await getWeaponBySlug(slug);

  if (!row) {
    return null;
  }

  const { metadata, source, ...weapon } = row;
  const parsedMetadata = weaponMetadataSchema.safeParse(metadata);

  return {
    weapon,
    source,
    verification: {
      verifiedAt: parsedMetadata.success
        ? (parsedMetadata.data.verifiedAt ?? null)
        : null,
      sourceUrls: parsedMetadata.success ? parsedMetadata.data.sourceUrls : [],
    },
  };
}
