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

const sources = [
  {
    name: "Activision",
    slug: "activision-warzone",
    websiteUrl: "https://www.callofduty.com/patchnotes",
    attributionText: "Official Call of Duty: Warzone patch notes and balance updates.",
    termsUrl: null,
    metadata: { contentTypes: ["patch_notes", "balance_updates"] },
  },
  {
    name: "CODMunity",
    slug: "codmunity",
    websiteUrl: "https://codmunity.gg/Database/Attachments",
    attributionText: "Community-reported weapon attachments, compatibility data and stat changes. Not verified by Activision.",
    termsUrl: null,
    metadata: { contentTypes: ["attachments", "weapon_compatibility", "community_stats"], verification: "community_unverified" },
  },
  {
    name: "Warzone Meta Editorial",
    slug: "warzone-meta-editorial",
    websiteUrl: null,
    attributionText: "Weapon catalog entries curated and maintained by the Warzone Meta project.",
    termsUrl: null,
    metadata: { contentTypes: ["weapon_catalog"], ownership: "first_party_editorial" },
  },
];

try {
  await sql.begin(async (transaction) => {
    for (const source of sources) {
      await transaction`
        insert into data_sources (
          name,
          slug,
          website_url,
          attribution_text,
          terms_url,
          metadata,
          is_active
        )
        values (
          ${source.name},
          ${source.slug},
          ${source.websiteUrl},
          ${source.attributionText},
          ${source.termsUrl},
          ${transaction.json(source.metadata)},
          true
        )
        on conflict (slug) do update set
          name = excluded.name,
          website_url = excluded.website_url,
          attribution_text = excluded.attribution_text,
          terms_url = excluded.terms_url,
          metadata = excluded.metadata,
          is_active = true,
          updated_at = now()
      `;
    }
  });

  const seededSources = await sql`
    select id, name, slug, website_url, is_active
    from data_sources
    where slug in ('activision-warzone', 'codmunity', 'warzone-meta-editorial')
    order by slug
  `;

  console.table(seededSources);
  console.log("Warzone Meta reference data seeded successfully.");
} finally {
  await sql.end();
}
