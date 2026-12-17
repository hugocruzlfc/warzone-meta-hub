import { formatSnakeCase } from "@/lib/weapons";
import type { WeaponAttachment } from "../schemas";

type Effect = WeaponAttachment["effects"][string];

function formatEffectValue({ value, unit, operation }: Effect) {
  const suffix = unit ? ` ${unit}` : "";

  if (operation === "add") {
    return `${value > 0 ? "+" : ""}${value}${suffix}`;
  }

  if (operation === "multiply") {
    return `×${value}${suffix}`;
  }

  return `${value}${suffix}`;
}

export function AttachmentCard({
  attachment,
}: {
  attachment: WeaponAttachment;
}) {
  const effects = Object.entries(attachment.effects);

  return (
    <li className="border-border bg-card flex flex-col gap-3 rounded-xl border p-4">
      <div>
        <h4 className="font-medium">{attachment.name}</h4>
        {attachment.description ? (
          <p className="text-muted-foreground mt-1 text-sm leading-6">
            {attachment.description}
          </p>
        ) : null}
      </div>

      {effects.length === 0 ? (
        // An empty `effects` object means "no verified effects", never zero.
        <p className="text-muted-foreground text-xs italic">
          No verified effects
        </p>
      ) : (
        <dl className="flex flex-col gap-1 text-sm">
          {effects.map(([key, effect]) => (
            <div
              key={key}
              className="flex items-baseline justify-between gap-3"
            >
              <dt className="text-muted-foreground">{formatSnakeCase(key)}</dt>
              <dd className="font-medium tabular-nums">
                {formatEffectValue(effect)}
                {effect.note ? (
                  <span className="text-muted-foreground ml-2 text-xs font-normal">
                    {effect.note}
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {attachment.source ? (
        <p className="text-muted-foreground mt-auto text-xs">
          Source: {attachment.source.name}
        </p>
      ) : null}
    </li>
  );
}
