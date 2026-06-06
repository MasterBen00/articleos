ALTER TABLE "articles" ADD COLUMN "rec_feedback" text;--> statement-breakpoint
ALTER TABLE "feeds" ADD COLUMN "is_muted" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "feeds" ADD COLUMN "include_keywords" text;--> statement-breakpoint
ALTER TABLE "feeds" ADD COLUMN "exclude_keywords" text;