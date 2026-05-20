import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { analyzedConversationsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  AnalyzeConversationBody,
  GetAnalyzedConversationParams,
  DeleteAnalyzedConversationParams,
} from "@workspace/api-zod";
import { getOpenAIClient } from "../lib/openai";

const router: IRouter = Router();

router.get("/analysis/conversations", async (_req, res): Promise<void> => {
  const conversations = await db
    .select()
    .from(analyzedConversationsTable)
    .orderBy(desc(analyzedConversationsTable.createdAt));
  res.json(conversations);
});

router.post("/analysis/conversations", async (req, res): Promise<void> => {
  const parsed = AnalyzeConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const client = getOpenAIClient();

  let analysisFields = {
    summary: null as string | null,
    emotionalProgression: null as string | null,
    toneShifts: null as string | null,
    communicationPatterns: null as string | null,
    keyInsights: null as string | null,
    suggestions: null as string | null,
    overallSentiment: null as string | null,
    conflictIndicators: null as string | null,
  };

  if (client) {
    const participants = parsed.data.participantNames ?? "participants";
    const platform = parsed.data.platform ?? "unspecified platform";

    const prompt = `Analyze the following conversation between ${participants} on ${platform}.

Provide a detailed psychological and communication analysis. Respond in JSON with exactly these keys:
- summary: A 3-4 sentence overview of what this conversation was about and how it unfolded
- emotionalProgression: How emotions evolved throughout the conversation (3-4 sentences)
- toneShifts: Notable changes in tone, energy, or formality (2-3 sentences)
- communicationPatterns: Recurring communication behaviors, styles, or patterns (3-4 sentences)  
- keyInsights: The most important psychological or relational insights from this exchange (3-4 sentences)
- suggestions: Constructive suggestions for improving communication or handling similar situations (2-3 sentences)
- overallSentiment: The dominant overall emotional tone (single phrase, e.g. "cautiously optimistic", "tense but resolving")
- conflictIndicators: Any signs of tension, misalignment, or unresolved conflict (2-3 sentences, or "None detected")

Conversation:
---
${parsed.data.rawContent.slice(0, 8000)}
---`;

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.5,
    });

    try {
      const raw = response.choices[0]?.message?.content ?? "{}";
      analysisFields = { ...analysisFields, ...JSON.parse(raw) };
    } catch {
      analysisFields.summary = response.choices[0]?.message?.content ?? "Analysis complete.";
    }
  } else {
    analysisFields.summary = "Set OPENAI_API_KEY to enable AI conversation analysis.";
  }

  const [saved] = await db
    .insert(analyzedConversationsTable)
    .values({
      title: parsed.data.title,
      rawContent: parsed.data.rawContent,
      platform: parsed.data.platform ?? null,
      participantNames: parsed.data.participantNames ?? null,
      ...analysisFields,
    })
    .returning();

  res.status(201).json(saved);
});

router.get("/analysis/conversations/:id", async (req, res): Promise<void> => {
  const params = GetAnalyzedConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [conversation] = await db
    .select()
    .from(analyzedConversationsTable)
    .where(eq(analyzedConversationsTable.id, params.data.id));

  if (!conversation) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  res.json(conversation);
});

router.delete("/analysis/conversations/:id", async (req, res): Promise<void> => {
  const params = DeleteAnalyzedConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(analyzedConversationsTable)
    .where(eq(analyzedConversationsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
