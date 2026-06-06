ALTER TABLE "articles" ADD COLUMN "tags" jsonb;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "category" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "enriched_at" timestamp with time zone;