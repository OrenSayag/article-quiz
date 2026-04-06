ALTER TABLE "collections" ALTER COLUMN "questions_per_article" SET DEFAULT 3;--> statement-breakpoint
ALTER TABLE "collections" ALTER COLUMN "difficulty" SET DEFAULT 'hard';--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD COLUMN "collection_url_id" text;--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_collection_url_id_collection_urls_id_fk" FOREIGN KEY ("collection_url_id") REFERENCES "public"."collection_urls"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quiz_attempts_collection_url_id_idx" ON "quiz_attempts" USING btree ("collection_url_id");