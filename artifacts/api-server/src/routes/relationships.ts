import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { relationshipsTable, relationshipNotesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateRelationshipBody,
  GetRelationshipParams,
  UpdateRelationshipParams,
  UpdateRelationshipBody,
  DeleteRelationshipParams,
  GenerateRelationshipInsightsParams,
  AddRelationshipNoteParams,
  AddRelationshipNoteBody,
} from "@workspace/api-zod";
import { getOpenAIClient } from "../lib/openai";

const router: IRouter = Router();

router.get("/relationships", async (_req, res): Promise<void> => {
  const relationships = await db
    .select()
    .from(relationshipsTable)
    .orderBy(desc(relationshipsTable.updatedAt));
  res.json(relationships);
});

router.post("/relationships", async (req, res): Promise<void> => {
  const parsed = CreateRelationshipBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [relationship] = await db.insert(relationshipsTable).values(parsed.data).returning();
  res.status(201).json(relationship);
});

router.get("/relationships/:id", async (req, res): Promise<void> => {
  const params = GetRelationshipParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [relationship] = await db
    .select()
    .from(relationshipsTable)
    .where(eq(relationshipsTable.id, params.data.id));
  if (!relationship) {
    res.status(404).json({ error: "Relationship not found" });
    return;
  }

  const recentNotes = await db
    .select()
    .from(relationshipNotesTable)
    .where(eq(relationshipNotesTable.relationshipId, params.data.id))
    .orderBy(desc(relationshipNotesTable.createdAt))
    .limit(20);

  res.json({ ...relationship, recentNotes });
});

router.patch("/relationships/:id", async (req, res): Promise<void> => {
  const params = UpdateRelationshipParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateRelationshipBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db
    .update(relationshipsTable)
    .set(parsed.data)
    .where(eq(relationshipsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Relationship not found" });
    return;
  }

  res.json(updated);
});

router.delete("/relationships/:id", async (req, res): Promise<void> => {
  const params = DeleteRelationshipParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(relationshipsTable)
    .where(eq(relationshipsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Relationship not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/relationships/:id/insights", async (req, res): Promise<void> => {
  const params = GenerateRelationshipInsightsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [relationship] = await db
    .select()
    .from(relationshipsTable)
    .where(eq(relationshipsTable.id, params.data.id));

  if (!relationship) {
    res.status(404).json({ error: "Relationship not found" });
    return;
  }

  const notes = await db
    .select()
    .from(relationshipNotesTable)
    .where(eq(relationshipNotesTable.relationshipId, params.data.id))
    .orderBy(desc(relationshipNotesTable.createdAt))
    .limit(30);

  const client = getOpenAIClient();
  const generatedAt = new Date().toISOString();

  if (!client) {
    res.json({
      relationshipId: relationship.id,
      insights: "Enable OPENAI_API_KEY to generate AI insights for this relationship.",
      communicationPatterns: "No data available.",
      suggestions: "Add notes and interactions to build context.",
      generatedAt,
    });
    return;
  }

  const noteSummary =
    notes.length > 0
      ? notes.map((n) => `[${n.noteType}] ${n.content}`).join("\n")
      : "No notes recorded yet.";

  const prompt = `You are analyzing a personal relationship. Given the following profile and notes, provide thoughtful insights.

Person: ${relationship.name} (${relationship.relationshipType})
Context: ${relationship.context ?? "Not provided"}
Communication style: ${relationship.communicationStyle ?? "Not noted"}
Notes: ${relationship.notes ?? "None"}
Recent observations:
${noteSummary}

Respond in JSON with exactly these keys: insights, communicationPatterns, suggestions
Each value should be a clear, concise paragraph (2-4 sentences).`;

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
    temperature: 0.6,
  });

  let result = { insights: "", communicationPatterns: "", suggestions: "" };
  try {
    const raw = response.choices[0]?.message?.content ?? "{}";
    result = { ...result, ...JSON.parse(raw) };
  } catch {
    result.insights = response.choices[0]?.message?.content ?? "";
  }

  res.json({
    relationshipId: relationship.id,
    insights: result.insights,
    communicationPatterns: result.communicationPatterns,
    suggestions: result.suggestions,
    generatedAt,
  });
});

router.post("/relationships/:id/notes", async (req, res): Promise<void> => {
  const params = AddRelationshipNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [relationship] = await db
    .select()
    .from(relationshipsTable)
    .where(eq(relationshipsTable.id, params.data.id));

  if (!relationship) {
    res.status(404).json({ error: "Relationship not found" });
    return;
  }

  const parsed = AddRelationshipNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [note] = await db
    .insert(relationshipNotesTable)
    .values({ relationshipId: params.data.id, ...parsed.data })
    .returning();

  res.status(201).json(note);
});

export default router;
