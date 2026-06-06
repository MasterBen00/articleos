ALTER TABLE "articles" ADD COLUMN "embedding" jsonb;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "embedding_model" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "embedded_at" timestamp with time zone;