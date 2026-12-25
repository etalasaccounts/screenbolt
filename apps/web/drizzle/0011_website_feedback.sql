CREATE TYPE "public"."feedback_audience" AS ENUM('everyone', 'link');--> statement-breakpoint
CREATE TYPE "public"."feedback_status" AS ENUM('new', 'doing', 'done');--> statement-breakpoint
CREATE TYPE "public"."feedback_verdict" AS ENUM('good', 'not_yet');--> statement-breakpoint
CREATE TABLE "feedback_comments" (
	"id" uuid PRIMARY KEY NOT NULL,
	"website_id" text NOT NULL,
	"visitor_id" text,
	"author_id" text,
	"body" text NOT NULL,
	"page_url" text NOT NULL,
	"page_title" text NOT NULL,
	"selector" text,
	"pin_x" double precision NOT NULL,
	"pin_y" double precision NOT NULL,
	"screenshot_url" text,
	"browser" text NOT NULL,
	"screen_width" integer NOT NULL,
	"screen_height" integer NOT NULL,
	"status" "feedback_status" DEFAULT 'new' NOT NULL,
	"verdict" "feedback_verdict",
	"assignee_id" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feedback_replies" (
	"id" text PRIMARY KEY NOT NULL,
	"comment_id" uuid NOT NULL,
	"is_from_visitor" boolean NOT NULL,
	"author_id" text,
	"body" text NOT NULL,
	"video_id" text,
	"seen_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feedback_visitors" (
	"id" text PRIMARY KEY NOT NULL,
	"website_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"name" text NOT NULL,
	"blocked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feedback_visitors_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "websites" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"host" text NOT NULL,
	"extra_hosts" text[] DEFAULT '{}' NOT NULL,
	"audience" "feedback_audience" DEFAULT 'everyone' NOT NULL,
	"is_hidden" boolean DEFAULT false NOT NULL,
	"github_repository" text,
	"last_seen_at" timestamp with time zone,
	"unknown_host" text,
	"removed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "websites_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "feedback_comments" ADD CONSTRAINT "feedback_comments_website_id_websites_id_fk" FOREIGN KEY ("website_id") REFERENCES "public"."websites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback_comments" ADD CONSTRAINT "feedback_comments_visitor_id_feedback_visitors_id_fk" FOREIGN KEY ("visitor_id") REFERENCES "public"."feedback_visitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback_comments" ADD CONSTRAINT "feedback_comments_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback_comments" ADD CONSTRAINT "feedback_comments_assignee_id_users_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback_replies" ADD CONSTRAINT "feedback_replies_comment_id_feedback_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."feedback_comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback_replies" ADD CONSTRAINT "feedback_replies_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback_replies" ADD CONSTRAINT "feedback_replies_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback_visitors" ADD CONSTRAINT "feedback_visitors_website_id_websites_id_fk" FOREIGN KEY ("website_id") REFERENCES "public"."websites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "websites" ADD CONSTRAINT "websites_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feedback_comments_website_idx" ON "feedback_comments" USING btree ("website_id","created_at");--> statement-breakpoint
CREATE INDEX "feedback_comments_visitor_idx" ON "feedback_comments" USING btree ("visitor_id");--> statement-breakpoint
CREATE INDEX "feedback_replies_comment_idx" ON "feedback_replies" USING btree ("comment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "websites_workspace_host_idx" ON "websites" USING btree ("workspace_id","host") WHERE "websites"."removed_at" is null;