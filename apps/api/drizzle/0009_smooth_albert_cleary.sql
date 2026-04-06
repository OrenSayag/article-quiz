CREATE TABLE "shared_quizzes" (
	"id" text PRIMARY KEY NOT NULL,
	"collection_id" text NOT NULL,
	"shared_by" text NOT NULL,
	"share_token" text NOT NULL,
	"title" text NOT NULL,
	"questions_snapshot" jsonb NOT NULL,
	"difficulty" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "shared_quizzes_share_token_unique" UNIQUE("share_token")
);
--> statement-breakpoint
ALTER TABLE "shared_quizzes" ADD CONSTRAINT "shared_quizzes_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shared_quizzes" ADD CONSTRAINT "shared_quizzes_shared_by_users_id_fk" FOREIGN KEY ("shared_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "shared_quizzes_collection_id_idx" ON "shared_quizzes" USING btree ("collection_id");