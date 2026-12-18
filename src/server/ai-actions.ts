"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { grammarPoints, passages, questions } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { GRADES, type Grade } from "@/lib/types";
import type { ActionState } from "@/components/forms";
import { AI_TYPES, generateDrafts, verifyDraft, type GenInput } from "./ai/generate";
import { AiNotConfiguredError, aiAvailable } from "./ai/provider";
import { AI_DAILY_LIMIT, aiJobsToday, logAiJob, saveDraft } from "./question-save";
import { visibleTo } from "./bank";

function friendlyAiError(e: unknown) {
  if (e instanceof AiNotConfiguredError) return e.message;
  const msg = String((e as Error)?.message ?? e);
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(msg)) return "무료 AI 사용량이 잠시 꽉 찼어요. 1~2분 뒤 다시 시도해 주세요.";
  if (/API key|PERMISSION_DENIED|401|403/i.test(msg)) return "AI 키가 올바르지 않아요. 관리자에게 문의해 주세요.";
  return "AI가 문제를 만들지 못했어요. 조건을 바꿔 다시 시도해 주세요.";
}

/** 생성 → 규칙 검사 → AI 풀이 검증 → 승인 대기로 저장 */
async function runGeneration(
  ctx: Awaited<ReturnType<typeof getTeacherContext>>,
  input: GenInput,
  meta: { textbookUnitId?: string | null; grammarPointId?: string | null; twinOfId?: string | null; kind: string },
): Promise<{ jobId: string; made: number } | { error: string }> {
  if (!aiAvailable()) return { error: new AiNotConfiguredError().message };
  if ((await aiJobsToday(ctx.user.id)) >= AI_DAILY_LIMIT) return { error: `AI 문제 만들기는 하루 ${AI_DAILY_LIMIT}번까지 할 수 있어요. 내일 다시 이용해 주세요.` };
  try {
    const drafts = await generateDrafts(input);
    let made = 0;
    for (const d of drafts) {
      let verification = null;
      if (!d.issues.length) {
        try {
          verification = await verifyDraft(input.type, d);
        } catch {
          verification = { ok: false, notes: "AI 검수를 하지 못했어요. 직접 확인해 주세요.", checkedAt: new Date().toISOString() };
        }
      } else {
        verification = { ok: false, notes: d.issues.join(" · "), checkedAt: new Date().toISOString() };
      }
      await saveDraft(d, {
        type: input.type,
        difficulty: input.difficulty,
        grade: input.grade ?? null,
        scope: "academy",
        academyId: ctx.academy.id,
        createdBy: ctx.user.id,
        status: "pending",
        source: "ai",
        textbookUnitId: meta.textbookUnitId,
        grammarPointId: meta.grammarPointId,
        twinOfId: meta.twinOfId,
        verification,
      });
      made++;
    }
    const jobId = await logAiJob(ctx.user.id, meta.kind, { ...input, sourcePassage: input.sourcePassage ? `(${input.sourcePassage.length}자)` : undefined }, made);
    return { jobId, made };
  } catch (e) {
    console.error("[ai] generation failed", e);
    await logAiJob(ctx.user.id, meta.kind, { type: input.type }, 0, String((e as Error)?.message ?? e).slice(0, 500));
    return { error: friendlyAiError(e) };
  }
}

export async function generateAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const type = String(fd.get("type") ?? "");
  if (!AI_TYPES.includes(type)) return { error: "유형을 골라 주세요." };
  const difficulty = Math.max(1, Math.min(5, Number(fd.get("difficulty") ?? 3) || 3));
  const gradeRaw = String(fd.get("grade") ?? "");
  const grade = (GRADES as string[]).includes(gradeRaw) ? (gradeRaw as Grade) : null;
  const count = Math.max(1, Math.min(5, Number(fd.get("count") ?? 3) || 3));
  const topic = String(fd.get("topic") ?? "").trim().slice(0, 100) || null;
  const mode = String(fd.get("mode") ?? "new");
  let sourcePassage: string | null = null;
  let textbookUnitId: string | null = null;
  if (mode === "text") {
    sourcePassage = String(fd.get("sourceText") ?? "").trim();
    if (sourcePassage.split(/\s+/).length < 30) return { error: "지문을 30단어 이상 붙여 넣어 주세요." };
    if (sourcePassage.length > 6000) return { error: "지문이 너무 길어요. 6,000자 이하로 나눠서 넣어 주세요." };
  } else if (mode === "unit") {
    const pid = String(fd.get("passageId") ?? "");
    const p = await db.query.passages.findFirst({ where: eq(passages.id, pid) });
    if (!p || (p.scope !== "public" && p.academyId !== ctx.academy.id)) return { error: "교과서 본문을 골라 주세요." };
    sourcePassage = p.body.replace(/<[^>]+>/g, "");
    textbookUnitId = p.textbookUnitId;
  }
  const gpId = String(fd.get("grammarPointId") ?? "") || null;
  const gp = gpId ? await db.query.grammarPoints.findFirst({ where: eq(grammarPoints.id, gpId) }) : null;

  const r = await runGeneration(
    ctx,
    { type, difficulty, grade, count, topic, sourcePassage, grammarPoint: gp?.name ?? null },
    { textbookUnitId, grammarPointId: gp?.id ?? null, kind: mode === "new" ? "generate" : "variant" },
  );
  if ("error" in r) return { error: r.error };
  redirect(`/t/review?made=${r.made}`);
}

/** 쌍둥이 문제: 같은 유형, 다른 지문 */
export async function generateTwinAction(questionId: string, count = 1) {
  const ctx = await getTeacherContext();
  const q = await db.query.questions.findFirst({ where: and(eq(questions.id, questionId), visibleTo(ctx.academy.id, "any")) });
  if (!q || !AI_TYPES.includes(q.type)) return { error: "이 문제는 쌍둥이를 만들 수 없어요." };
  const p = q.passageId ? await db.query.passages.findFirst({ where: eq(passages.id, q.passageId) }) : null;
  const r = await runGeneration(
    ctx,
    { type: q.type, difficulty: q.difficulty, grade: (q.grade as Grade) ?? null, count: Math.max(1, Math.min(3, Number(count) || 1)), twinOf: { passage: p?.body ?? "", content: q.content, answer: q.answer } },
    { grammarPointId: q.grammarPointId, textbookUnitId: q.textbookUnitId, twinOfId: q.id, kind: "twin" },
  );
  if ("error" in r) return { error: r.error };
  redirect(`/t/review?made=${r.made}`);
}

async function pendingOwned(ctx: Awaited<ReturnType<typeof getTeacherContext>>, ids: string[]) {
  if (!ids.length) return [];
  return db
    .select({ id: questions.id, passageId: questions.passageId })
    .from(questions)
    .where(and(inArray(questions.id, ids), eq(questions.academyId, ctx.academy.id), inArray(questions.status, ["pending", "draft"])));
}

export async function approveQuestions(ids: string[]) {
  const ctx = await getTeacherContext();
  const rows = await pendingOwned(ctx, ids.map(String).slice(0, 200));
  if (!rows.length) return { error: "승인할 문제가 없어요." };
  await db.update(questions).set({ status: "approved", updatedAt: new Date() }).where(inArray(questions.id, rows.map((r) => r.id)));
  const pids = rows.map((r) => r.passageId).filter((x): x is string => !!x);
  if (pids.length) await db.update(passages).set({ status: "approved" }).where(and(inArray(passages.id, pids), eq(passages.academyId, ctx.academy.id)));
  revalidatePath("/t/review");
  revalidatePath("/t/bank");
  return { ok: true, message: `${rows.length}문제를 승인했어요. 문제은행에서 쓸 수 있어요.` };
}

/** 승인 대기 중 'AI 검수 통과' 문제 한꺼번에 승인 */
export async function approveAllVerified() {
  const ctx = await getTeacherContext();
  const rows = await db
    .select({ id: questions.id, v: questions.aiVerification })
    .from(questions)
    .where(and(eq(questions.academyId, ctx.academy.id), eq(questions.status, "pending")));
  const ok = rows.filter((r) => r.v?.ok).map((r) => r.id);
  if (!ok.length) return { error: "AI 검수를 통과한 대기 문제가 없어요." };
  return approveQuestions(ok);
}

export async function rejectQuestion(id: string) {
  const ctx = await getTeacherContext();
  const rows = await pendingOwned(ctx, [String(id)]);
  if (!rows.length) return { error: "삭제할 수 없는 문제예요." };
  await db.delete(questions).where(eq(questions.id, rows[0].id));
  // 다른 문제가 쓰지 않는 지문이면 같이 지운다
  if (rows[0].passageId) {
    const other = await db.query.questions.findFirst({ where: eq(questions.passageId, rows[0].passageId), columns: { id: true } });
    if (!other) await db.delete(passages).where(and(eq(passages.id, rows[0].passageId), eq(passages.academyId, ctx.academy.id)));
  }
  revalidatePath("/t/review");
  return { ok: true };
}
