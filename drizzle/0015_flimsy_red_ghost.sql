ALTER TABLE "articles" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "reader_font_family" text DEFAULT 'sans' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "reader_theme" text DEFAULT 'system' NOT NULL;