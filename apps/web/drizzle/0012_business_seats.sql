CREATE TABLE "orders" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"plan" "plan" NOT NULL,
	"seats" integer NOT NULL,
	"is_adding" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "seats" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- A Business plan from before the seats covered everyone in the workspaces of its owner. It still does.
UPDATE "subscriptions" SET "seats" = "people"."total" FROM (
	SELECT "workspaces"."user_id", count(DISTINCT "workspace_members"."user_id")::integer AS "total"
	FROM "workspace_members" INNER JOIN "workspaces" ON "workspaces"."id" = "workspace_members"."workspace_id"
	GROUP BY "workspaces"."user_id"
) AS "people" WHERE "people"."user_id" = "subscriptions"."user_id" AND "subscriptions"."plan" = 'business';
