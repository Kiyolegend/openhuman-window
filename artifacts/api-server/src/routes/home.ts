import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  conversationsTable,
  messagesTable,
  memoryChunksTable,
  relationshipsTable,
  journalEntriesTable,
} from "@workspace/db";
import { desc, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/home/summary", async (req, res): Promise<void> => {
  const [[convCount], [msgCount], [memCount], [relCount], [journalCount]] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(conversationsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(messagesTable),
    db.select({ count: sql<number>`count(*)::int` }).from(memoryChunksTable),
    db.select({ count: sql<number>`count(*)::int` }).from(relationshipsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(journalEntriesTable),
  ]);

  const [recentConversations, recentMemory, recentJournalEntries] = await Promise.all([
    db.select().from(conversationsTable).orderBy(desc(conversationsTable.createdAt)).limit(5),
    db.select().from(memoryChunksTable).orderBy(desc(memoryChunksTable.createdAt)).limit(5),
    db.select().from(journalEntriesTable).orderBy(desc(journalEntriesTable.createdAt)).limit(3),
  ]);

  res.json({
    totalConversations: convCount?.count ?? 0,
    totalMessages: msgCount?.count ?? 0,
    totalMemoryChunks: memCount?.count ?? 0,
    totalRelationships: relCount?.count ?? 0,
    totalJournalEntries: journalCount?.count ?? 0,
    recentConversations,
    recentMemory,
    recentJournalEntries,
  });
});

export default router;
