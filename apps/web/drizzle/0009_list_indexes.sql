CREATE INDEX "comments_video_newest_index" ON "comments" USING btree ("video_id","created_at");--> statement-breakpoint
CREATE INDEX "device_tokens_user_index" ON "device_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "video_views_video_index" ON "video_views" USING btree ("video_id");--> statement-breakpoint
CREATE INDEX "videos_workspace_newest_index" ON "videos" USING btree ("workspace_id","created_at","id");--> statement-breakpoint
CREATE INDEX "videos_user_index" ON "videos" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "workspace_invites_workspace_index" ON "workspace_invites" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "workspace_members_user_index" ON "workspace_members" USING btree ("user_id");