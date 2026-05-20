import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const relationshipsTable = pgTable("relationships", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  relationshipType: text("relationship_type").notNull().default("contact"),
  handle: text("handle"),
  context: text("context"),
  communicationStyle: text("communication_style"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertRelationshipSchema = createInsertSchema(relationshipsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertRelationship = z.infer<typeof insertRelationshipSchema>;
export type Relationship = typeof relationshipsTable.$inferSelect;

export const relationshipNotesTable = pgTable("relationship_notes", {
  id: serial("id").primaryKey(),
  relationshipId: integer("relationship_id").notNull().references(() => relationshipsTable.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  noteType: text("note_type").notNull().default("observation"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertRelationshipNoteSchema = createInsertSchema(relationshipNotesTable).omit({ id: true, createdAt: true });
export type InsertRelationshipNote = z.infer<typeof insertRelationshipNoteSchema>;
export type RelationshipNote = typeof relationshipNotesTable.$inferSelect;
