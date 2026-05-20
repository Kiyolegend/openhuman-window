import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { conversationsTable, messagesTable } from "@workspace/db";
import { eq, desc, asc } from "drizzle-orm";
import {
  CreateConversationBody,
  GetConversationParams,
  DeleteConversationParams,
  SendMessageParams,
  SendMessageBody,
} from "@workspace/api-zod";
import { getOpenAIClient } from "../lib/openai";
import { generateEmbedding } from "../lib/openai";
import { db as dbClient } from "@workspace/db";
import { memoryChunksTable } from "@workspace/db";
import { cosineSimilarity } from "../lib/openai";

const router: IRouter = Router();

router.get("/chat/conversations", async (_req, res): Promise<void> => {
  const conversations = await db
    .select()
    .from(conversationsTable)
    .orderBy(desc(conversationsTable.createdAt));
  res.json(conversations);
});

router.post("/chat/conversations", async (req, res): Promise<void> => {
  const parsed = CreateConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [conv] = await db.insert(conversationsTable).values(parsed.data).returning();
  res.status(201).json(conv);
});

router.get("/chat/conversations/:id", async (req, res): Promise<void> => {
  const params = GetConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [conv] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id));
  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }
  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(asc(messagesTable.createdAt));
  res.json({ ...conv, messages });
});

router.delete("/chat/conversations/:id", async (req, res): Promise<void> => {
  const params = DeleteConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }
  res.sendStatus(204);
});

router.post("/chat/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = SendMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = SendMessageBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const conversationId = params.data.id;
  const userContent = body.data.content;

  const [conv] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, conversationId));
  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  await db.insert(messagesTable).values({ conversationId, role: "user", content: userContent });

  const history = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationId))
    .orderBy(asc(messagesTable.createdAt));

  let memoryContext = "";
  const embedding = await generateEmbedding(userContent);
  if (embedding) {
    const allMemory = await dbClient.select().from(memoryChunksTable).limit(200);
    const scored = allMemory
      .filter((m) => m.embeddingJson)
      .map((m) => {
        const vec = JSON.parse(m.embeddingJson!) as number[];
        return { m, score: cosineSimilarity(embedding, vec) };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    if (scored.length > 0) {
      memoryContext =
        "\n\n[Relevant memories]\n" +
        scored.map((s) => `- ${s.m.content}`).join("\n");
    }
  }

  const client = getOpenAIClient();

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  if (!client) {
    const fallback = "I am OpenHuman. To enable AI responses, please set the OPENAI_API_KEY environment variable.";
    res.write(`data: ${JSON.stringify({ text: fallback })}\n\n`);
    await db.insert(messagesTable).values({ conversationId, role: "assistant", content: fallback });
    res.write("data: [DONE]\n\n");
    res.end();
    return;
  }

  const systemPrompt = `You are OpenHuman, a sophisticated personal cognitive AI assistant. You help the user think more clearly, remember what matters, understand the people in their life, and reflect on their own patterns and growth.

Be precise, thoughtful, and direct. Avoid filler phrases. Match the user's depth.${memoryContext}`;

  const openaiMessages = [
    { role: "system" as const, content: systemPrompt },
    ...history.slice(-20).map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
  ];

  const stream = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: openaiMessages,
    stream: true,
    temperature: 0.7,
  });

  let fullResponse = "";
  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content ?? "";
    if (delta) {
      fullResponse += delta;
      res.write(`data: ${JSON.stringify({ text: delta })}\n\n`);
    }
  }

  await db.insert(messagesTable).values({ conversationId, role: "assistant", content: fullResponse });

  const memEmbed = await generateEmbedding(userContent);
  if (memEmbed && userContent.length > 20) {
    await dbClient.insert(memoryChunksTable).values({
      content: userContent,
      source: "chat",
      memoryType: "episodic",
      sourceRef: `conversation:${conversationId}`,
      embeddingJson: JSON.stringify(memEmbed),
    });
  }

  res.write("data: [DONE]\n\n");
  res.end();
});

export default router;
