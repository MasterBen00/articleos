ALTER TABLE "articles" ADD COLUMN "total_read_seconds" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "max_scroll_pct" integer DEFAULT 0 NOT NULL;