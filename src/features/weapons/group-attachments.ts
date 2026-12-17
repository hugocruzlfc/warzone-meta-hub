import { compareAttachmentSlots } from "@/lib/weapons";
import type { WeaponAttachment } from "./schemas";

export type AttachmentGroup = {
  slot: string;
  attachments: WeaponAttachment[];
};

/** Group attachments by slot, in display order, keeping name order inside. */
export function groupAttachmentsBySlot(
  attachments: WeaponAttachment[],
): AttachmentGroup[] {
  const bySlot = new Map<string, WeaponAttachment[]>();

  for (const attachment of attachments) {
    const list = bySlot.get(attachment.slot) ?? [];
    list.push(attachment);
    bySlot.set(attachment.slot, list);
  }

  return [...bySlot.entries()]
    .sort(([a], [b]) => compareAttachmentSlots(a, b))
    .map(([slot, items]) => ({
      slot,
      attachments: items.sort((a, b) => a.name.localeCompare(b.name)),
    }));
}
