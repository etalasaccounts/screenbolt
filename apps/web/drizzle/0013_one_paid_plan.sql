ALTER TABLE "orders" ALTER COLUMN "plan" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "plan" SET DEFAULT 'premium';--> statement-breakpoint
ALTER TABLE "subscriptions" ALTER COLUMN "plan" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "subscriptions" ALTER COLUMN "plan" SET DEFAULT 'free';--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "months" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
DROP TYPE "public"."plan";--> statement-breakpoint
-- Pro was for one person. Its owner gets a place for everyone who is already in their workspaces.
UPDATE "subscriptions" SET "seats" = greatest("subscriptions"."seats", "people"."total") FROM (
	SELECT "workspaces"."user_id", count(DISTINCT "workspace_members"."user_id")::integer AS "total"
	FROM "workspace_members" INNER JOIN "workspaces" ON "workspaces"."id" = "workspace_members"."workspace_id"
	GROUP BY "workspaces"."user_id"
) AS "people" WHERE "people"."user_id" = "subscriptions"."user_id" AND "subscriptions"."plan" = 'pro';--> statement-breakpoint
UPDATE "subscriptions" SET "plan" = 'premium' WHERE "plan" IN ('pro', 'business');--> statement-breakpoint
UPDATE "orders" SET "plan" = 'premium';
