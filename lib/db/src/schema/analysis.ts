import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const analyzedConversationsTable = pgTable("analyzed_conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  rawContent: text("raw_content").notNull(),
  platform: text("platform"),
  participantNames: text("participant_names"),
  summary: text("summary"),
  emotionalProgression: text("emotional_progression"),
  toneShifts: text("tone_shifts"),
  communicationPatterns: text("communication_patterns"),
  keyInsights: text("key_insights"),
  suggestions: text("suggestions"),
  overallSentiment: text("overall_sentiment"),
  conflictIndicators: text("conflict_indicators"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAnalyzedConversationSchema = createInsertSchema(analyzedConversationsTable).omit({ id: true, createdAt: true });
export type InsertAnalyzedConversation = z.infer<typeof insertAnalyzedConversationSchema>;
export type AnalyzedConversation = typeof analyzedConversationsTable.$inferSelect;
