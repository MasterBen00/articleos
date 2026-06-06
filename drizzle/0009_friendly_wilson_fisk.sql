ALTER TABLE "feeds" ADD COLUMN "last_error" text;--> statement-breakpoint
ALTER TABLE "feeds" ADD COLUMN "last_error_at" timestamp with time zone;