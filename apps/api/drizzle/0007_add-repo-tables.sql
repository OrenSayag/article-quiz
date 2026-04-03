CREATE TABLE "repo_modules" (
	"id" text PRIMARY KEY NOT NULL,
	"repo_id" text NOT NULL,
	"collection_url_id" text,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"source_files" jsonb NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"content_markdown" text
);
--> statement-breakpoint
CREATE TABLE "repos" (
	"id" text PRIMARY KEY NOT NULL,
	"github_url" text NOT NULL,
	"owner" text NOT NULL,
	"name" text NOT NULL,
	"default_branch" text NOT NULL,
	"commit_sha" text NOT NULL,
	"tree_json" jsonb NOT NULL,
	"readme_markdown" text,
	"language_coverage" integer,
	"analyzed_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "collection_urls" ADD COLUMN "repo_module_id" text;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "source_type" text DEFAULT 'article' NOT NULL;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "repo_id" text;--> statement-breakpoint
ALTER TABLE "repo_modules" ADD CONSTRAINT "repo_modules_repo_id_repos_id_fk" FOREIGN KEY ("repo_id") REFERENCES "public"."repos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "repo_modules_repo_id_idx" ON "repo_modules" USING btree ("repo_id");--> statement-breakpoint
CREATE UNIQUE INDEX "repos_owner_name_sha_idx" ON "repos" USING btree ("owner","name","commit_sha");--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_repo_id_repos_id_fk" FOREIGN KEY ("repo_id") REFERENCES "public"."repos"("id") ON DELETE no action ON UPDATE no action;