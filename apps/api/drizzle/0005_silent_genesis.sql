DROP INDEX "quizzes_url_hash_questions_idx";--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "difficulty" text DEFAULT 'medium' NOT NULL;--> statement-breakpoint
ALTER TABLE "quizzes" ADD COLUMN "difficulty" text DEFAULT 'medium' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "quizzes_url_hash_questions_difficulty_idx" ON "quizzes" USING btree ("url_hash","questions_per_article","difficulty");