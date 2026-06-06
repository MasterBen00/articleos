ALTER TABLE "articles" ADD COLUMN "is_archived" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "is_favorite" boolean DEFAULT false NOT NULL;