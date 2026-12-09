CREATE TYPE "public"."attachment_slot" AS ENUM('muzzle', 'barrel', 'optic', 'underbarrel', 'magazine', 'rear_grip', 'stock', 'laser', 'ammunition', 'bolt', 'trigger', 'comb', 'guard', 'conversion_kit', 'perk');--> statement-breakpoint
CREATE TYPE "public"."patch_type" AS ENUM('major', 'minor', 'hotfix', 'season');--> statement-breakpoint
CREATE TYPE "public"."sync_status" AS ENUM('running', 'succeeded', 'failed', 'partially_succeeded');--> statement-breakpoint
CREATE TYPE "public"."weapon_category" AS ENUM('assault_rifle', 'submachine_gun', 'shotgun', 'light_machine_gun', 'marksman_rifle', 'sniper_rifle', 'pistol', 'launcher', 'melee');--> statement-breakpoint
CREATE TABLE "data_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"slug" varchar(80) NOT NULL,
	"website_url" text,
	"attribution_text" text,
	"terms_url" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sync_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"status" "sync_status" DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"records_read" integer DEFAULT 0 NOT NULL,
	"records_created" integer DEFAULT 0 NOT NULL,
	"records_updated" integer DEFAULT 0 NOT NULL,
	"error_message" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weapon_external_ids" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"weapon_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	"external_id" varchar(160) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weapon_stat_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"weapon_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	"game_version" varchar(80),
	"metric_schema_version" varchar(30) DEFAULT '1' NOT NULL,
	"metrics" jsonb NOT NULL,
	"raw_payload" jsonb,
	"observed_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weapons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"slug" varchar(140) NOT NULL,
	"category" "weapon_category" NOT NULL,
	"game" varchar(40) DEFAULT 'warzone' NOT NULL,
	"game_version" varchar(80),
	"description" text,
	"image_url" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"slug" varchar(140) NOT NULL,
	"slot" "attachment_slot" NOT NULL,
	"description" text,
	"image_url" text,
	"game" varchar(40) DEFAULT 'warzone' NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weapon_attachments" (
	"weapon_id" uuid NOT NULL,
	"attachment_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "loadout_attachments" (
	"loadout_id" uuid NOT NULL,
	"attachment_id" uuid NOT NULL,
	"slot" "attachment_slot" NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "loadouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"weapon_id" uuid NOT NULL,
	"source_id" uuid,
	"name" varchar(140) NOT NULL,
	"slug" varchar(160) NOT NULL,
	"description" text,
	"game_mode" varchar(60),
	"playstyle" varchar(60),
	"is_featured" boolean DEFAULT false NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meta_snapshot_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"snapshot_id" uuid NOT NULL,
	"weapon_id" uuid NOT NULL,
	"rank" integer NOT NULL,
	"pick_rate" numeric(10, 6),
	"win_rate" numeric(10, 6),
	"kill_death_ratio" numeric(8, 4),
	"usage_count" integer,
	"metrics" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meta_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"game" varchar(40) DEFAULT 'warzone' NOT NULL,
	"game_version" varchar(80),
	"game_mode" varchar(60),
	"region" varchar(40),
	"captured_at" timestamp with time zone NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(160) NOT NULL,
	"title" varchar(180) NOT NULL,
	"version" varchar(80),
	"type" "patch_type" NOT NULL,
	"summary" text,
	"source_url" text,
	"published_at" timestamp with time zone NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weapon_balance_changes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patch_id" uuid NOT NULL,
	"weapon_id" uuid NOT NULL,
	"change_type" varchar(60) NOT NULL,
	"description" text NOT NULL,
	"before_value" jsonb,
	"after_value" jsonb,
	"source_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sync_runs" ADD CONSTRAINT "sync_runs_source_id_data_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."data_sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weapon_external_ids" ADD CONSTRAINT "weapon_external_ids_weapon_id_weapons_id_fk" FOREIGN KEY ("weapon_id") REFERENCES "public"."weapons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weapon_external_ids" ADD CONSTRAINT "weapon_external_ids_source_id_data_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."data_sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weapon_stat_snapshots" ADD CONSTRAINT "weapon_stat_snapshots_weapon_id_weapons_id_fk" FOREIGN KEY ("weapon_id") REFERENCES "public"."weapons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weapon_stat_snapshots" ADD CONSTRAINT "weapon_stat_snapshots_source_id_data_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."data_sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weapon_attachments" ADD CONSTRAINT "weapon_attachments_weapon_id_weapons_id_fk" FOREIGN KEY ("weapon_id") REFERENCES "public"."weapons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weapon_attachments" ADD CONSTRAINT "weapon_attachments_attachment_id_attachments_id_fk" FOREIGN KEY ("attachment_id") REFERENCES "public"."attachments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loadout_attachments" ADD CONSTRAINT "loadout_attachments_loadout_id_loadouts_id_fk" FOREIGN KEY ("loadout_id") REFERENCES "public"."loadouts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loadout_attachments" ADD CONSTRAINT "loadout_attachments_attachment_id_attachments_id_fk" FOREIGN KEY ("attachment_id") REFERENCES "public"."attachments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loadouts" ADD CONSTRAINT "loadouts_weapon_id_weapons_id_fk" FOREIGN KEY ("weapon_id") REFERENCES "public"."weapons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loadouts" ADD CONSTRAINT "loadouts_source_id_data_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."data_sources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meta_snapshot_entries" ADD CONSTRAINT "meta_snapshot_entries_snapshot_id_meta_snapshots_id_fk" FOREIGN KEY ("snapshot_id") REFERENCES "public"."meta_snapshots"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meta_snapshot_entries" ADD CONSTRAINT "meta_snapshot_entries_weapon_id_weapons_id_fk" FOREIGN KEY ("weapon_id") REFERENCES "public"."weapons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meta_snapshots" ADD CONSTRAINT "meta_snapshots_source_id_data_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."data_sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weapon_balance_changes" ADD CONSTRAINT "weapon_balance_changes_patch_id_patches_id_fk" FOREIGN KEY ("patch_id") REFERENCES "public"."patches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weapon_balance_changes" ADD CONSTRAINT "weapon_balance_changes_weapon_id_weapons_id_fk" FOREIGN KEY ("weapon_id") REFERENCES "public"."weapons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "data_sources_slug_uidx" ON "data_sources" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "sync_runs_source_started_idx" ON "sync_runs" USING btree ("source_id","started_at");--> statement-breakpoint
CREATE INDEX "sync_runs_status_idx" ON "sync_runs" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "weapon_external_ids_source_external_uidx" ON "weapon_external_ids" USING btree ("source_id","external_id");--> statement-breakpoint
CREATE UNIQUE INDEX "weapon_external_ids_weapon_source_uidx" ON "weapon_external_ids" USING btree ("weapon_id","source_id");--> statement-breakpoint
CREATE INDEX "weapon_external_ids_weapon_idx" ON "weapon_external_ids" USING btree ("weapon_id");--> statement-breakpoint
CREATE INDEX "weapon_stats_weapon_observed_idx" ON "weapon_stat_snapshots" USING btree ("weapon_id","observed_at");--> statement-breakpoint
CREATE INDEX "weapon_stats_source_observed_idx" ON "weapon_stat_snapshots" USING btree ("source_id","observed_at");--> statement-breakpoint
CREATE INDEX "weapon_stats_game_version_idx" ON "weapon_stat_snapshots" USING btree ("game_version");--> statement-breakpoint
CREATE UNIQUE INDEX "weapons_slug_uidx" ON "weapons" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "weapons_category_idx" ON "weapons" USING btree ("category");--> statement-breakpoint
CREATE INDEX "weapons_game_version_idx" ON "weapons" USING btree ("game","game_version");--> statement-breakpoint
CREATE UNIQUE INDEX "attachments_slug_uidx" ON "attachments" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "attachments_slot_idx" ON "attachments" USING btree ("slot");--> statement-breakpoint
CREATE UNIQUE INDEX "weapon_attachments_pk" ON "weapon_attachments" USING btree ("weapon_id","attachment_id");--> statement-breakpoint
CREATE INDEX "weapon_attachments_attachment_idx" ON "weapon_attachments" USING btree ("attachment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "loadout_attachments_slot_uidx" ON "loadout_attachments" USING btree ("loadout_id","slot");--> statement-breakpoint
CREATE UNIQUE INDEX "loadout_attachments_attachment_uidx" ON "loadout_attachments" USING btree ("loadout_id","attachment_id");--> statement-breakpoint
CREATE INDEX "loadout_attachments_attachment_idx" ON "loadout_attachments" USING btree ("attachment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "loadouts_slug_uidx" ON "loadouts" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "loadouts_weapon_idx" ON "loadouts" USING btree ("weapon_id");--> statement-breakpoint
CREATE INDEX "loadouts_source_idx" ON "loadouts" USING btree ("source_id");--> statement-breakpoint
CREATE INDEX "loadouts_featured_idx" ON "loadouts" USING btree ("is_featured");--> statement-breakpoint
CREATE UNIQUE INDEX "meta_snapshot_entries_snapshot_weapon_uidx" ON "meta_snapshot_entries" USING btree ("snapshot_id","weapon_id");--> statement-breakpoint
CREATE UNIQUE INDEX "meta_snapshot_entries_snapshot_rank_uidx" ON "meta_snapshot_entries" USING btree ("snapshot_id","rank");--> statement-breakpoint
CREATE INDEX "meta_snapshot_entries_weapon_idx" ON "meta_snapshot_entries" USING btree ("weapon_id");--> statement-breakpoint
CREATE INDEX "meta_snapshots_source_captured_idx" ON "meta_snapshots" USING btree ("source_id","captured_at");--> statement-breakpoint
CREATE INDEX "meta_snapshots_game_version_idx" ON "meta_snapshots" USING btree ("game","game_version");--> statement-breakpoint
CREATE UNIQUE INDEX "patches_slug_uidx" ON "patches" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "patches_published_at_idx" ON "patches" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "patches_version_idx" ON "patches" USING btree ("version");--> statement-breakpoint
CREATE INDEX "weapon_balance_changes_patch_idx" ON "weapon_balance_changes" USING btree ("patch_id");--> statement-breakpoint
CREATE INDEX "weapon_balance_changes_weapon_idx" ON "weapon_balance_changes" USING btree ("weapon_id");