import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { memoryChunksTable } from "@workspace/db";
import { eq, desc, ilike, or, sql } from "drizzle-orm";
import {
  CreateMemoryBody,
  DeleteMemoryParams,
  SearchMemoryQueryParams,
  ListMemoryQueryParams,
} from "@workspace/api-zod";
import { generateEmbedding, cosineSimilarity } from "../lib/openai";

const router: IRouter = Router();

router.get("/memory", async (req, res): Promise<void> => {
  const params = ListMemoryQueryParams.safeParse(req.query);
  const limit = params.success && params.data.limit ? params.data.limit : 50;

  let query = db.select().from(memoryChunksTable).orderBy(desc(memoryChunksTable.createdAt)).$dynamic();

  const chunks = await query.limit(limit);

  const filtered =
    params.success && params.data.source
      ? chunks.filter((c) => c.source === params.data.source)
      : params.success && params.data.type
        ? chunks.filter((c) => c.memoryType === params.data.type)
        : chunks;

  res.json(filtered.map((c) => ({ ...c, score: null })));
});

router.post("/memory", async (req, res): Promise<void> => {
  const parsed = CreateMemoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const embedding = await generateEmbedding(parsed.data.content);
  const [chunk] = await db
    .insert(memoryChunksTable)
    .values({
      ...parsed.data,
      embeddingJson: embedding ? JSON.stringify(embedding) : null,
    })
    .returning();

  res.status(201).json({ ...chunk, score: null });
});

router.get("/memory/search", async (req, res): Promise<void> => {
  const params = SearchMemoryQueryParams.safeParse(req.query);
  if (!params.success || !params.data.q) {
    res.status(400).json({ error: "Query parameter 'q' is required" });
    return;
  }

  const limit = params.data.limit ?? 10;
  const queryText = params.data.q;

  const allChunks = await db.select().from(memoryChunksTable).limit(500);

  const queryEmbedding = await generateEmbedding(queryText);

  if (queryEmbedding) {
    const scored = allChunks
      .map((chunk) => {
        let score = 0;
        if (chunk.embeddingJson) {
          const vec = JSON.parse(chunk.embeddingJson) as number[];
          score = cosineSimilarity(queryEmbedding, vec);
        } else {
          score = chunk.content.toLowerCase().includes(queryText.toLowerCase()) ? 0.3 : 0;
        }
        return { ...chunk, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    res.json(scored);
    return;
  }

  const lower = queryText.toLowerCase();
  const results = allChunks
    .filter((c) => c.content.toLowerCase().includes(lower))
    .slice(0, limit)
    .map((c) => ({ ...c, score: 0.5 }));

  res.json(results);
});

router.get("/memory/stats", async (_req, res): Promise<void> => {
  const [total, bySource, byType] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(memoryChunksTable),
    db
      .select({
        source: memoryChunksTable.source,
        count: sql<number>`count(*)::int`,
      })
      .from(memoryChunksTable)
      .groupBy(memoryChunksTable.source),
    db
      .select({
        memoryType: memoryChunksTable.memoryType,
        count: sql<number>`count(*)::int`,
      })
      .from(memoryChunksTable)
      .groupBy(memoryChunksTable.memoryType),
  ]);

  res.json({
    total: total[0]?.count ?? 0,
    bySource,
    byType,
  });
});

router.delete("/memory/:id", async (req, res): Promise<void> => {
  const params = DeleteMemoryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(memoryChunksTable).where(eq(memoryChunksTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
