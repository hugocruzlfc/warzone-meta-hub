import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { WeaponsExplorer } from "@/features/weapons/components/weapons-explorer";
import { WeaponCardSkeleton } from "@/features/weapons/components/weapon-card";

export const metadata: Metadata = {
  title: "Weapons",
  description: "Browse Warzone weapons by name and category.",
};

export default function WeaponsPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8 sm:px-10 lg:px-12">
      <header className="flex items-center justify-between border-b border-border pb-6">
        <Link href="/" className="flex items-center gap-3 font-semibold tracking-tight">
          <span className="grid size-9 place-items-center rounded-lg bg-primary text-sm font-black text-primary-foreground">
            WM
          </span>
          <span>
            WARZONE <span className="text-primary">META</span>
          </span>
        </Link>
      </header>

      <section className="flex flex-1 flex-col gap-8 py-10">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Weapons
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Browse the Warzone weapon catalog. Open a weapon to see its details
            and attachments.
          </p>
        </div>

        <Suspense
          fallback={
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => (
                <WeaponCardSkeleton key={index} />
              ))}
            </ul>
          }
        >
          <WeaponsExplorer />
        </Suspense>
      </section>

      <footer className="border-t border-border py-5 text-xs text-muted-foreground">
        Warzone Meta is an independent community project and is not affiliated
        with Activision.
      </footer>
    </main>
  );
}
