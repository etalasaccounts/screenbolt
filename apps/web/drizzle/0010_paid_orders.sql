CREATE TABLE "paid_orders" (
	"order_id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- Orders that were paid before this table existed must not count again.
INSERT INTO "paid_orders" ("order_id") SELECT "midtrans_order_id" FROM "subscriptions" WHERE "midtrans_order_id" IS NOT NULL;
