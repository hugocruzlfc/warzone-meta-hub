"use client";

import { ApiError } from "@/lib/api/client";
import { formatSnakeCase, weaponCategoryLabels } from "@/lib/weapons";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { groupAttachmentsBySlot } from "../group-attachments";
import { useWeapon, useWeaponAttachments } from "../hooks";
import { AttachmentCard } from "./attachment-card";

const buttonClass =
  "h-10 rounded-lg border border-border bg-card px-4 text-sm transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function BackLink() {
  return (
    <Link
      href="/weapons"
      className="text-muted-foreground hover:text-foreground focus-visible:outline-primary inline-flex w-fit items-center gap-2 rounded text-sm focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      All weapons
    </Link>
  );
}

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString("en", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function Attachments({ slug }: { slug: string }) {
  const { data, isPending, isError, refetch } = useWeaponAttachments(slug);

  if (isPending) {
    return (
      <div aria-hidden="true" className="flex flex-col gap-3">
        <div className="bg-card h-24 animate-pulse rounded-xl border" />
        <div className="bg-card h-24 animate-pulse rounded-xl border" />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="border-border bg-card flex flex-col items-start gap-3 rounded-xl border p-6"
      >
        <p className="font-medium">Couldn&apos;t load attachments</p>
        <button type="button" className={buttonClass} onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const groups = groupAttachmentsBySlot(data.attachments);

  if (groups.length === 0) {
    return (
      <div className="border-border rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">No attachments catalogued yet</p>
        <p className="text-muted-foreground mt-1 text-sm">
          This does not mean the weapon has none; they haven&apos;t been added
          to the catalog.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {groups.map((group) => (
        <section key={group.slot} aria-labelledby={`slot-${group.slot}`}>
          <h3
            id={`slot-${group.slot}`}
            className="text-muted-foreground mb-3 text-xs font-medium tracking-wider uppercase"
          >
            {formatSnakeCase(group.slot)}
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {group.attachments.map((attachment) => (
              <AttachmentCard key={attachment.id} attachment={attachment} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function WeaponDetail({ slug }: { slug: string }) {
  const { data, isPending, isError, error, refetch } = useWeapon(slug);

  if (isPending) {
    return (
      <div aria-busy="true" className="flex flex-col gap-4">
        <BackLink />
        <div className="bg-card h-10 w-64 animate-pulse rounded-lg" />
        <div className="bg-card h-24 animate-pulse rounded-xl border" />
      </div>
    );
  }

  if (isError) {
    const notFound =
      error instanceof ApiError &&
      (error.status === 404 || error.status === 400);

    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <div
          role="alert"
          className="border-border bg-card flex flex-col items-start gap-3 rounded-xl border p-6"
        >
          <p className="font-medium">
            {notFound ? "Weapon not found" : "Couldn't load this weapon"}
          </p>
          <p className="text-muted-foreground text-sm">
            {notFound
              ? "It may have been renamed or removed from the catalog."
              : error instanceof Error
                ? error.message
                : "Something went wrong."}
          </p>
          {notFound ? null : (
            <button
              type="button"
              className={buttonClass}
              onClick={() => refetch()}
            >
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const { weapon, source, verification } = data;
  const verifiedAt = verification.verifiedAt
    ? formatDate(verification.verifiedAt)
    : null;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <BackLink />
        <div>
          <p className="text-primary text-xs font-medium tracking-wider uppercase">
            {weaponCategoryLabels[weapon.category]}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            {weapon.name}
          </h1>
          {weapon.description ? (
            <p className="text-muted-foreground mt-3 max-w-2xl text-sm leading-6">
              {weapon.description}
            </p>
          ) : null}
        </div>

        <dl className="border-border bg-card grid max-w-2xl gap-4 rounded-xl border p-5 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground text-xs uppercase">Game</dt>
            <dd className="mt-1">
              {weapon.game}
              {weapon.gameVersion ? ` · ${weapon.gameVersion}` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs uppercase">Source</dt>
            <dd className="mt-1">
              {source ? (
                source.websiteUrl ? (
                  <a
                    href={source.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary underline underline-offset-2"
                  >
                    {source.name}
                  </a>
                ) : (
                  source.name
                )
              ) : (
                "Not specified"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs uppercase">
              Last verified
            </dt>
            <dd className="mt-1">{verifiedAt ?? "Not verified"}</dd>
          </div>
        </dl>

        {source?.attributionText ? (
          <p className="text-muted-foreground max-w-2xl text-xs">
            {source.attributionText}
          </p>
        ) : null}

        {verification.sourceUrls.length > 0 ? (
          <ul className="text-muted-foreground flex flex-col gap-1 text-xs">
            {verification.sourceUrls.map((url) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary break-all underline underline-offset-2"
                >
                  {url}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <section
        aria-labelledby="attachments-heading"
        className="flex flex-col gap-5"
      >
        <h2 id="attachments-heading" className="text-xl font-semibold">
          Attachments
        </h2>
        <Attachments slug={slug} />
      </section>
    </div>
  );
}
