import { pgTable, text, serial, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const memoryChunksTable = pgTable("memory_chunks", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  source: text("source").notNull().default("manual"),
  memoryType: text("memory_type").notNull().default("general"),
  sourceRef: text("source_ref"),
  importanceScore: real("importance_score"),
  emotionalTags: text("emotional_tags"),
  topicTags: text("topic_tags"),
  embeddingJson: text("embedding_json"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMemoryChunkSchema = createInsertSchema(memoryChunksTable).omit({ id: true, createdAt: true });
export type InsertMemoryChunk = z.infer<typeof insertMemoryChunkSchema>;
export type MemoryChunk = typeof memoryChunksTable.$inferSelect;
