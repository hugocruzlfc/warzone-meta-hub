import { getWeaponAttachmentsBySlug } from "@/server/repositories/weapon-attachment-repository";

export async function getWeaponAttachments(slug: string) {
  const result = await getWeaponAttachmentsBySlug(slug);

  if (!result) {
    return null;
  }

  return {
    weapon: result.weapon,
    attachments: result.attachments,
    total: result.attachments.length,
  };
}
