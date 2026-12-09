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

const sourceSlug = "activision-warzone";
const verifiedAt = "2026-12-09";

const sources = {
  launch: [
    "https://www.callofduty.com/blog/2026/11/call-of-duty-modern-warfare-4-warzone-season-1",
    "https://www.callofduty.com/blog/2026/10/call-of-duty-modern-warfare-4-launch-multiplayer-operators-weapons-equipment-create-a-class",
  ],
  season1: [
    "https://www.callofduty.com/patchnotes/2026/11/call-of-duty-mw4-warzone-season-1-patch-notes",
  ],
  season1Reloaded: [
    "https://www.callofduty.com/patchnotes/2026/12/call-of-duty-mw4-warzone-season-1-reloaded-patch-notes",
  ],
};

const weapons = [
  // Modern Warfare 4 launch arsenal (33 weapons confirmed for Warzone Season 1).
  { name: "Han 86", slug: "han-86", category: "assault_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "M4", slug: "m4", category: "assault_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Hyeon Burst", slug: "hyeon-burst", category: "assault_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Patriot XMR", slug: "patriot-xmr", category: "assault_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Kastov 762", slug: "kastov-762", category: "assault_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Oden", slug: "oden", category: "assault_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Axion", slug: "axion", category: "assault_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Cronen Squall", slug: "cronen-squall", category: "assault_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },

  { name: "ISO Nightshade", slug: "iso-nightshade", category: "submachine_gun", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "VEL 46", slug: "vel-46", category: "submachine_gun", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Wz.55 Striga", slug: "wz-55-striga", category: "submachine_gun", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "PPSh-41", slug: "ppsh-41", category: "submachine_gun", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "X-58 Nyx", slug: "x-58-nyx", category: "submachine_gun", gameVersion: "mw4-launch", sourceUrls: sources.launch },

  { name: "Rezi 12", slug: "rezi-12", category: "shotgun", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Warlord", slug: "warlord", category: "shotgun", gameVersion: "mw4-launch", sourceUrls: sources.launch },

  { name: "FiNN LMG", slug: "finn-lmg", category: "light_machine_gun", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Type 73", slug: "type-73", category: "light_machine_gun", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "APOC-338", slug: "apoc-338", category: "light_machine_gun", gameVersion: "mw4-launch", sourceUrls: sources.launch },

  { name: "MAR-9", slug: "mar-9", category: "marksman_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Oris 8.6", slug: "oris-8-6", category: "marksman_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Mosin-Nagant", slug: "mosin-nagant", category: "marksman_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },

  { name: "KG-7 Vulcan", slug: "kg-7-vulcan", category: "sniper_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Astaroth .57", slug: "astaroth-57", category: "sniper_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Signal 50", slug: "signal-50", category: "sniper_rifle", gameVersion: "mw4-launch", sourceUrls: sources.launch },

  { name: "SANG 9mm", slug: "sang-9mm", category: "pistol", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Krait P68", slug: "krait-p68", category: "pistol", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: ".50 GS", slug: "50-gs", category: "pistol", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "Mojave .357", slug: "mojave-357", category: "pistol", gameVersion: "mw4-launch", sourceUrls: sources.launch },

  { name: "PILA", slug: "pila", category: "launcher", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "RPG-8", slug: "rpg-8", category: "launcher", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "JOKR", slug: "jokr", category: "launcher", gameVersion: "mw4-launch", sourceUrls: sources.launch },
  { name: "PM-40 Anvil", slug: "pm-40-anvil", category: "launcher", gameVersion: "mw4-launch", sourceUrls: sources.launch },

  { name: "FSS Carbon Edge 1095", slug: "fss-carbon-edge-1095", category: "melee", gameVersion: "mw4-launch", sourceUrls: sources.launch },

  // Additional weapons introduced during Season 1.
  { name: "Cronen Osprey", slug: "cronen-osprey", category: "assault_rifle", gameVersion: "mw4-season-1", sourceUrls: sources.season1 },
  { name: "CSG-35", slug: "csg-35", category: "submachine_gun", gameVersion: "mw4-season-1", sourceUrls: sources.season1 },

  // Season 1 Reloaded event weapons.
  { name: "JAK 12", slug: "jak-12", category: "shotgun", gameVersion: "mw4-season-1-reloaded", sourceUrls: sources.season1Reloaded },
  { name: "ZLR Talonhawk", slug: "zlr-talonhawk", category: "melee", gameVersion: "mw4-season-1-reloaded", sourceUrls: sources.season1Reloaded },
];

if (weapons.length !== 37) {
  throw new Error(`Expected 37 curated weapons, received ${weapons.length}.`);
}

const duplicateSlugs = weapons
  .map(({ slug }) => slug)
  .filter((slug, index, slugs) => slugs.indexOf(slug) !== index);

if (duplicateSlugs.length > 0) {
  throw new Error(`Duplicate weapon slugs: ${duplicateSlugs.join(", ")}`);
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
      throw new Error("Activision source not found. Run pnpm db:seed first.");
    }

    for (const weapon of weapons) {
      const metadata = {
        catalog: "modern-warfare-4",
        sourceSlug,
        sourceUrls: weapon.sourceUrls,
        verifiedAt,
      };

      await transaction`
        insert into weapons (
          name,
          slug,
          category,
          game,
          game_version,
          is_active,
          metadata
        )
        values (
          ${weapon.name},
          ${weapon.slug},
          ${weapon.category},
          'warzone',
          ${weapon.gameVersion},
          true,
          ${transaction.json(metadata)}
        )
        on conflict (slug) do update set
          name = excluded.name,
          category = excluded.category,
          game = excluded.game,
          game_version = excluded.game_version,
          is_active = true,
          metadata = weapons.metadata || excluded.metadata,
          updated_at = now()
      `;
    }
  });

  const seededWeapons = await sql`
    select category, count(*)::int as total
    from weapons
    where game = 'warzone'
      and metadata->>'catalog' = 'modern-warfare-4'
    group by category
    order by category
  `;

  console.table(seededWeapons);
  console.log(`Seeded ${weapons.length} Modern Warfare 4 weapons for Warzone.`);
} finally {
  await sql.end();
}
