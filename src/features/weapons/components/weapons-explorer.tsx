"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { weaponCategories, weaponCategoryLabels } from "@/lib/weapons";
import { useWeapons } from "../hooks";
import {
  WEAPONS_PAGE_SIZE,
  buildWeaponsQueryString,
  parseWeaponsFilters,
  type WeaponsFilters,
} from "../search-params";
import { WeaponCard, WeaponCardSkeleton } from "./weapon-card";

const controlClass =
  "h-10 rounded-lg border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const buttonClass =
  "h-10 rounded-lg border border-border bg-card px-4 text-sm transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50";

export function WeaponsExplorer() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = parseWeaponsFilters(searchParams);

  const [searchText, setSearchText] = useState(filters.q);
  const lastPushedQuery = useRef(filters.q);

  function updateUrl(next: WeaponsFilters, mode: "push" | "replace" = "push") {
    const qs = buildWeaponsQueryString(next);
    const url = qs ? `${pathname}?${qs}` : pathname;
    router[mode](url, { scroll: false });
  }

  // Keep the input in sync when the URL changes from outside (back/forward).
  useEffect(() => {
    if (filters.q !== lastPushedQuery.current) {
      lastPushedQuery.current = filters.q;
      setSearchText(filters.q);
    }
  }, [filters.q]);

  // Debounce typing into the URL; filter changes reset pagination.
  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed === filters.q) return;

    const timeout = setTimeout(() => {
      lastPushedQuery.current = trimmed;
      updateUrl({ ...filters, q: trimmed, page: 1 }, "replace");
    }, 300);

    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  const { data, isPending, isError, error, refetch, isFetching } = useWeapons({
    q: filters.q || undefined,
    category: filters.category || undefined,
    limit: WEAPONS_PAGE_SIZE,
    offset: (filters.page - 1) * WEAPONS_PAGE_SIZE,
  });

  const total = data?.pagination.total ?? 0;
  const totalPages = Math.max(Math.ceil(total / WEAPONS_PAGE_SIZE), 1);
  const hasFilters = Boolean(filters.q || filters.category);

  return (
    <div className="flex flex-col gap-6">
      <form
        role="search"
        aria-label="Filter weapons"
        className="flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="relative flex-1">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <label htmlFor="weapon-search" className="sr-only">
            Search weapons
          </label>
          <input
            id="weapon-search"
            type="search"
            value={searchText}
            maxLength={80}
            placeholder="Search weapons…"
            autoComplete="off"
            onChange={(event) => setSearchText(event.target.value)}
            className={`${controlClass} w-full pl-9`}
          />
        </div>

        <label htmlFor="weapon-category" className="sr-only">
          Category
        </label>
        <select
          id="weapon-category"
          value={filters.category}
          onChange={(event) =>
            updateUrl({
              ...filters,
              category: event.target.value as WeaponsFilters["category"],
              page: 1,
            })
          }
          className={controlClass}
        >
          <option value="">All categories</option>
          {weaponCategories.map((category) => (
            <option key={category} value={category}>
              {weaponCategoryLabels[category]}
            </option>
          ))}
        </select>

        {hasFilters ? (
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              lastPushedQuery.current = "";
              setSearchText("");
              updateUrl({ q: "", category: "", page: 1 });
            }}
          >
            Clear
          </button>
        ) : null}
      </form>

      <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
        {isPending
          ? "Loading weapons…"
          : isError
            ? ""
            : `${total} ${total === 1 ? "weapon" : "weapons"}`}
      </p>

      {isError ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-6"
        >
          <p className="font-medium">Couldn&apos;t load weapons</p>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "Something went wrong."}
          </p>
          <button type="button" className={buttonClass} onClick={() => refetch()}>
            Try again
          </button>
        </div>
      ) : isPending ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <WeaponCardSkeleton key={index} />
          ))}
        </ul>
      ) : data.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center">
          <p className="font-medium">No weapons found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasFilters
              ? "Try a different search or category."
              : "The weapon catalog is empty."}
          </p>
        </div>
      ) : (
        <ul
          aria-busy={isFetching}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {data.items.map((weapon) => (
            <WeaponCard key={weapon.id} weapon={weapon} />
          ))}
        </ul>
      )}

      {data && total > WEAPONS_PAGE_SIZE ? (
        <nav
          aria-label="Pagination"
          className="flex items-center justify-between gap-3"
        >
          <button
            type="button"
            className={buttonClass}
            disabled={filters.page <= 1}
            onClick={() => updateUrl({ ...filters, page: filters.page - 1 })}
          >
            Previous
          </button>
          <span className="text-sm text-muted-foreground">
            Page {filters.page} of {totalPages}
          </span>
          <button
            type="button"
            className={buttonClass}
            disabled={!data.pagination.hasMore}
            onClick={() => updateUrl({ ...filters, page: filters.page + 1 })}
          >
            Next
          </button>
        </nav>
      ) : null}
    </div>
  );
}
