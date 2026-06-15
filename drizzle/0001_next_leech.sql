CREATE INDEX "event_logs_trace_id_idx" ON "event_logs" USING btree ("trace_id");--> statement-breakpoint
CREATE INDEX "event_logs_name_idx" ON "event_logs" USING btree ("event_name");--> statement-breakpoint
CREATE INDEX "event_logs_status_idx" ON "event_logs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "transcript_verifications_transcript_id_idx" ON "transcript_verifications" USING btree ("transcript_id");--> statement-breakpoint
CREATE INDEX "transcript_verifications_verification_id_idx" ON "transcript_verifications" USING btree ("verification_id");