import { Crosshair } from "lucide-react";
import Link from "next/link";
import { weaponCategoryLabels } from "@/lib/weapons";
import type { Weapon } from "../schemas";

export function WeaponCard({ weapon }: { weapon: Weapon }) {
  return (
    <li>
      <Link
        href={`/weapons/${weapon.slug}`}
        className="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="mb-6 grid size-10 place-items-center rounded-lg bg-muted text-primary">
          <Crosshair size={20} aria-hidden="true" />
        </div>
        <h3 className="font-medium group-hover:text-primary">{weapon.name}</h3>
        <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
          {weaponCategoryLabels[weapon.category]}
        </p>
        {weapon.gameVersion ? (
          <p className="mt-auto pt-5 text-xs text-muted-foreground">
            {weapon.gameVersion}
          </p>
        ) : null}
      </Link>
    </li>
  );
}

export function WeaponCardSkeleton() {
  return (
    <li
      aria-hidden="true"
      className="h-40 animate-pulse rounded-xl border border-border bg-card"
    />
  );
}
