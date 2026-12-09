ALTER TABLE "weapon_attachments" ADD COLUMN "game_version" varchar(80);--> statement-breakpoint
ALTER TABLE "weapon_attachments" ADD COLUMN "effects" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "weapon_attachments" ADD COLUMN "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
CREATE INDEX "weapon_attachments_game_version_idx" ON "weapon_attachments" USING btree ("game_version");