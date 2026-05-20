import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { journalEntriesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateJournalEntryBody,
  GetJournalEntryParams,
  UpdateJournalEntryParams,
  UpdateJournalEntryBody,
  DeleteJournalEntryParams,
  ReflectOnJournalEntryParams,
  ListJournalEntriesQueryParams,
} from "@workspace/api-zod";
import { getOpenAIClient } from "../lib/openai";

const router: IRouter = Router();

router.get("/journal", async (req, res): Promise<void> => {
  const params = ListJournalEntriesQueryParams.safeParse(req.query);
  const limit = params.success && params.data.limit ? params.data.limit : 50;

  let entries = await db
    .select()
    .from(journalEntriesTable)
    .orderBy(desc(journalEntriesTable.createdAt))
    .limit(limit);

  if (params.success && params.data.mood) {
    entries = entries.filter((e) => e.mood === params.data.mood);
  }

  res.json(entries);
});

router.post("/journal", async (req, res): Promise<void> => {
  const parsed = CreateJournalEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [entry] = await db.insert(journalEntriesTable).values(parsed.data).returning();
  res.status(201).json(entry);
});

router.get("/journal/insights", async (_req, res): Promise<void> => {
  const entries = await db
    .select()
    .from(journalEntriesTable)
    .orderBy(desc(journalEntriesTable.createdAt))
    .limit(30);

  const totalEntries = entries.length;
  const withMood = entries.filter((e) => e.moodScore != null);
  const averageMoodScore =
    withMood.length > 0
      ? withMood.reduce((sum, e) => sum + (e.moodScore ?? 0), 0) / withMood.length
      : null;

  const client = getOpenAIClient();
  const defaultInsights = {
    totalEntries,
    averageMoodScore,
    commonThemes: "Add journal entries to discover patterns.",
    recurringPatterns: "Patterns emerge after multiple entries.",
    recentTrend: withMood.length >= 3
      ? (withMood[0].moodScore ?? 5) > (withMood[withMood.length - 1].moodScore ?? 5)
        ? "Mood trending upward recently"
        : "Mood trending downward recently"
      : "Not enough data for trends yet",
  };

  if (!client || entries.length < 2) {
    res.json(defaultInsights);
    return;
  }

  const entrySummary = entries
    .slice(0, 15)
    .map((e) => `[${e.createdAt.toISOString().split("T")[0]}] mood: ${e.mood ?? "unset"} (${e.moodScore ?? "?"})\n${e.content.slice(0, 300)}`)
    .join("\n\n---\n\n");

  const prompt = `Analyze these journal entries and return JSON with exactly these keys: commonThemes, recurringPatterns, recentTrend.
Each value should be a clear 2-3 sentence analysis.

${entrySummary}`;

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
    temperature: 0.5,
  });

  let aiResult = { commonThemes: "", recurringPatterns: "", recentTrend: "" };
  try {
    const raw = response.choices[0]?.message?.content ?? "{}";
    aiResult = { ...aiResult, ...JSON.parse(raw) };
  } catch {
    aiResult.commonThemes = response.choices[0]?.message?.content ?? "";
  }

  res.json({
    totalEntries,
    averageMoodScore,
    commonThemes: aiResult.commonThemes || defaultInsights.commonThemes,
    recurringPatterns: aiResult.recurringPatterns || defaultInsights.recurringPatterns,
    recentTrend: aiResult.recentTrend || defaultInsights.recentTrend,
  });
});

router.get("/journal/:id", async (req, res): Promise<void> => {
  const params = GetJournalEntryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [entry] = await db
    .select()
    .from(journalEntriesTable)
    .where(eq(journalEntriesTable.id, params.data.id));

  if (!entry) {
    res.status(404).json({ error: "Journal entry not found" });
    return;
  }

  res.json(entry);
});

router.patch("/journal/:id", async (req, res): Promise<void> => {
  const params = UpdateJournalEntryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateJournalEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db
    .update(journalEntriesTable)
    .set(parsed.data)
    .where(eq(journalEntriesTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Journal entry not found" });
    return;
  }

  res.json(updated);
});

router.delete("/journal/:id", async (req, res): Promise<void> => {
  const params = DeleteJournalEntryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(journalEntriesTable)
    .where(eq(journalEntriesTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Journal entry not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/journal/:id/reflect", async (req, res): Promise<void> => {
  const params = ReflectOnJournalEntryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [entry] = await db
    .select()
    .from(journalEntriesTable)
    .where(eq(journalEntriesTable.id, params.data.id));

  if (!entry) {
    res.status(404).json({ error: "Journal entry not found" });
    return;
  }

  const generatedAt = new Date().toISOString();
  const client = getOpenAIClient();

  if (!client) {
    res.json({
      content: "Set OPENAI_API_KEY to enable AI reflection on your journal entries.",
      patterns: "Reflection requires an AI connection.",
      suggestions: "Configure your API key in the environment settings.",
      emotionalTone: entry.mood ?? null,
      generatedAt,
    });
    return;
  }

  const prompt = `You are a thoughtful reflective companion. Read this journal entry and provide a deep, honest reflection.

Journal entry${entry.title ? ` — "${entry.title}"` : ""}:
Mood: ${entry.mood ?? "unset"} (${entry.moodScore ?? "?"}/10)
${entry.content}

Respond in JSON with exactly these keys:
- content: A warm, insightful reflection on what was written (3-5 sentences)
- patterns: Any patterns, themes, or recurring elements you notice (2-3 sentences)
- suggestions: Gentle suggestions for growth or next steps (2-3 sentences)
- emotionalTone: A single descriptive word for the dominant emotional tone`;

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
    temperature: 0.7,
  });

  let result = { content: "", patterns: "", suggestions: "", emotionalTone: null as string | null };
  try {
    const raw = response.choices[0]?.message?.content ?? "{}";
    result = { ...result, ...JSON.parse(raw) };
  } catch {
    result.content = response.choices[0]?.message?.content ?? "";
  }

  await db
    .update(journalEntriesTable)
    .set({ aiReflection: result.content })
    .where(eq(journalEntriesTable.id, params.data.id));

  res.json({ ...result, generatedAt });
});

export default router;
