import { WeaponDetail } from "@/features/weapons/components/weapon-detail";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Weapon details",
  description: "Weapon details and attachments with data sources.",
};

async function WeaponDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return <WeaponDetail slug={slug} />;
}

export default function WeaponDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8 sm:px-10 lg:px-12">
      <header className="border-border flex items-center justify-between border-b pb-6">
        <Link
          href="/"
          className="flex items-center gap-3 font-semibold tracking-tight"
        >
          <span className="bg-primary text-primary-foreground grid size-9 place-items-center rounded-lg text-sm font-black">
            WM
          </span>
          <span>
            WARZONE <span className="text-primary">META</span>
          </span>
        </Link>
      </header>

      <section className="flex flex-1 flex-col py-10">
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="bg-card h-40 animate-pulse rounded-xl border"
            />
          }
        >
          <WeaponDetailLoader params={params} />
        </Suspense>
      </section>

      <footer className="border-border text-muted-foreground border-t py-5 text-xs">
        Warzone Meta is an independent community project and is not affiliated
        with Activision.
      </footer>
    </main>
  );
}
