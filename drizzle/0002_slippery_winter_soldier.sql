ALTER TABLE "articles" ADD COLUMN "summary" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "summary_model" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "summarized_at" timestamp with time zone;