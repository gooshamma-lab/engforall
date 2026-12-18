import "server-only";
import { and, count, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { aiJobs, passages, questions } from "@/db/schema";
import { newId } from "@/lib/ids";
import { TYPE_MAP } from "@/lib/question-types";
import type { GenDraft } from "@/lib/question-check";
import type { AiVerification, Grade } from "@/lib/types";

export type SaveMeta = {
  type: string;
  difficulty: number;
  grade?: Grade | string | null;
  scope: "public" | "academy";
  academyId: string | null;
  createdBy: string;
  status: "approved" | "pending";
  source: "ai" | "teacher" | "admin";
  textbookUnitId?: string | null;
  grammarPointId?: string | null;
  twinOfId?: string | null;
  verification?: AiVerification | null;
  category?: string;
  /** 이미 있는 지문에 문제만 추가할 때 */
  passageId?: string | null;
  /** 출처 메모 (예: 2025 고1 3월 학평, 학원 내부용) */
  sourceNote?: string | null;
};

/** 문제 초안(지문 포함) 저장 → 문제 id */
export async function saveDraft(d: GenDraft, m: SaveMeta) {
  const def = TYPE_MAP[m.type];
  let passageId = m.passageId ?? null;
  if (!passageId && d.passage?.body) {
    passageId = newId();
    await db.insert(passages).values({
      id: passageId,
      scope: m.scope,
      academyId: m.academyId,
      createdBy: m.createdBy,
      body: d.passage.body,
      parts: d.passage.parts ?? null,
      translation: d.passage.translation ?? null,
      vocab: d.passage.vocab ?? null,
      source: m.source,
      sourceNote: m.sourceNote ?? null,
      grade: m.grade ?? null,
      textbookUnitId: m.textbookUnitId ?? null,
      wordCount: d.passage.body.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length,
      status: m.status,
    });
  }
  const id = newId();
  await db.insert(questions).values({
    id,
    passageId,
    type: m.type,
    format: def.format,
    category: m.category ?? (m.textbookUnitId ? "naesin" : def.category),
    difficulty: Math.max(1, Math.min(5, m.difficulty)),
    grade: m.grade ?? null,
    content: d.content,
    answer: d.answer,
    explanation: d.explanation,
    grammarPointId: m.grammarPointId ?? null,
    textbookUnitId: m.textbookUnitId ?? null,
    scope: m.scope,
    academyId: m.academyId,
    createdBy: m.createdBy,
    status: m.status,
    source: m.source,
    aiVerification: m.verification ?? null,
    twinOfId: m.twinOfId ?? null,
    points: def.points,
  });
  return id;
}

/** 무료 AI 한도 보호: 사용자당 하루 생성 요청 수 */
export async function aiJobsToday(userId: string) {
  const since = new Date(Date.now() - 24 * 3600 * 1000);
  const [r] = await db.select({ n: count() }).from(aiJobs).where(and(eq(aiJobs.userId, userId), gte(aiJobs.createdAt, since)));
  return r.n;
}

export const AI_DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 40);

export async function logAiJob(userId: string, kind: string, input: unknown, resultCount: number, error?: string) {
  const id = newId();
  await db.insert(aiJobs).values({ id, userId, kind, input: input as object, resultCount, status: error ? "error" : "done", error: error ?? null });
  return id;
}
