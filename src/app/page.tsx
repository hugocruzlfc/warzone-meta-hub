import { Activity, Crosshair, Database, Swords } from "lucide-react";
import Link from "next/link";

const areas = [
  {
    icon: Crosshair,
    title: "Weapon meta",
    description: "Explore the weapons shaping the current Warzone meta.",
    status: "Coming soon",
  },
  {
    icon: Swords,
    title: "Loadouts",
    description: "Find and compare weapon builds and attachments.",
    status: "Coming soon",
  },
  {
    icon: Activity,
    title: "Balance updates",
    description: "Track weapon adjustments and game updates.",
    status: "Coming soon",
  },
  {
    icon: Database,
    title: "Weapon data",
    description: "Browse weapon stats with transparent data sources.",
    status: "Coming soon",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8 sm:px-10 lg:px-12">
      <header className="flex items-center justify-between border-b border-border pb-6">
        <Link href="/" className="flex items-center gap-3 font-semibold tracking-tight">
          <span className="grid size-9 place-items-center rounded-lg bg-primary text-sm font-black text-primary-foreground">
            WM
          </span>
          <span>WARZONE <span className="text-primary">META</span></span>
        </Link>
        <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
          Community project
        </span>
      </header>

      <section className="flex flex-1 flex-col justify-center py-20">
        <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground">
          <span className="size-2 rounded-full bg-primary" />
          Your Warzone intelligence hub
        </div>

        <h1 className="max-w-4xl text-5xl font-semibold tracking-tight sm:text-6xl lg:text-7xl">
          Know the meta.
          <br />
          <span className="text-primary">Win the fight.</span>
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
          Weapon rankings, loadouts, stats and balance updates — bringing the
          Warzone meta together in one place.
        </p>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {areas.map(({ icon: Icon, title, description, status }) => (
            <article
              key={title}
              className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50"
            >
              <div className="mb-8 grid size-10 place-items-center rounded-lg bg-muted text-primary">
                <Icon size={20} aria-hidden="true" />
              </div>
              <h2 className="font-medium">{title}</h2>
              <p className="mt-2 min-h-12 text-sm leading-6 text-muted-foreground">
                {description}
              </p>
              <p className="mt-5 text-xs font-medium uppercase tracking-wider text-primary">
                {status}
              </p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-5 text-xs text-muted-foreground">
        Warzone Meta is an independent community project and is not affiliated
        with Activision.
      </footer>
    </main>
  );
}
