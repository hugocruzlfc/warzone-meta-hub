import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env" });
config({ path: ".env.local", override: true });

const requiredVariables = ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD"];
const missingVariables = requiredVariables.filter((name) => !process.env[name]);

if (missingVariables.length > 0) {
  throw new Error(`Missing database environment variables: ${missingVariables.join(", ")}`);
}

const sql = postgres({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: "require",
  max: 1,
});

const sourceSlug = "codmunity";
const weaponSlug = "m4";
const gameVersion = "mw4-season-1";
const sourceUrl = "https://codmunity.gg/es/weapon/mw4/m4?game=mw4";
const capturedAt = "2026-12-09";

const attachments = [
  { name: "ZLR Type C", slug: "zlr-type-c", slot: "optic" },
  { name: "XRK Mil-Tac Suppressor", slug: "xrk-mil-tac-suppressor", slot: "muzzle" },
  { name: "Hurricane Grip", slug: "hurricane-grip", slot: "underbarrel" },
  { name: "Hurricane Stock", slug: "hurricane-stock", slot: "stock" },
  { name: "SA Laz-500", slug: "sa-laz-500", slot: "laser" },
];

if (attachments.length !== 5) {
  throw new Error(`Expected 5 M4 attachments, received ${attachments.length}.`);
}

const duplicateSlugs = attachments
  .map(({ slug }) => slug)
  .filter((slug, index, slugs) => slugs.indexOf(slug) !== index);

if (duplicateSlugs.length > 0) {
  throw new Error(`Duplicate attachment slugs: ${duplicateSlugs.join(", ")}`);
}

try {
  await sql.begin(async (transaction) => {
    const [source] = await transaction`
      select id
      from data_sources
      where slug = ${sourceSlug} and is_active = true
      limit 1
    `;

    if (!source) {
      throw new Error("CODMunity source not found. Run pnpm db:seed first.");
    }

    const [weapon] = await transaction`
      select id
      from weapons
      where slug = ${weaponSlug}
        and game = 'warzone'
        and is_active = true
      limit 1
    `;

    if (!weapon) {
      throw new Error("M4 weapon not found. Run pnpm db:seed:weapons first.");
    }

    for (const attachment of attachments) {
      const attachmentMetadata = {
        catalog: "modern-warfare-4",
        sourceSlug,
        sourceUrls: [sourceUrl],
        sourceType: "community",
        capturedAt,
        verification: "not_verified_by_activision",
      };

      const [savedAttachment] = await transaction`
        insert into attachments (
          name,
          slug,
          slot,
          game,
          metadata
        )
        values (
          ${attachment.name},
          ${attachment.slug},
          ${attachment.slot},
          'warzone',
          ${transaction.json(attachmentMetadata)}
        )
        on conflict (slug) do update set
          name = excluded.name,
          slot = excluded.slot,
          game = excluded.game,
          metadata = attachments.metadata || excluded.metadata,
          updated_at = now()
        returning id
      `;

      const relationMetadata = {
        sourceSlug,
        sourceUrls: [sourceUrl],
        sourceType: "community",
        capturedAt,
        note: "Listed by CODMunity in a community-reported Warzone M4 loadout. Not verified by Activision.",
      };

      await transaction`
        insert into weapon_attachments (
          weapon_id,
          attachment_id,
          game_version,
          effects,
          metadata
        )
        values (
          ${weapon.id},
          ${savedAttachment.id},
          ${gameVersion},
          ${transaction.json({})},
          ${transaction.json(relationMetadata)}
        )
        on conflict (weapon_id, attachment_id) do update set
          game_version = excluded.game_version,
          metadata = weapon_attachments.metadata || excluded.metadata
      `;
    }
  });

  const seededAttachments = await sql`
    select
      a.name,
      a.slot,
      w.name as weapon,
      wa.game_version,
      wa.effects
    from weapon_attachments wa
    inner join attachments a on a.id = wa.attachment_id
    inner join weapons w on w.id = wa.weapon_id
    where w.slug = ${weaponSlug}
      and a.metadata->>'sourceSlug' = ${sourceSlug}
    order by a.slot, a.name
  `;

  console.table(seededAttachments);
  console.log(`Seeded ${attachments.length} community-reported attachments for the M4.`);
} finally {
  await sql.end();
}
