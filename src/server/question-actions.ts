"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { passages, questionReports, questions, textbookUnits, grammarPoints } from "@/db/schema";
import { getCurrentUser, getTeacherContext } from "@/lib/session";
import { TYPE_MAP } from "@/lib/question-types";
import { checkDraft, type GenDraft } from "@/lib/question-check";
import { GRADES } from "@/lib/types";
import { newId } from "@/lib/ids";
import type { ActionState } from "@/components/forms";
import { saveDraft } from "./question-save";

export type EditorPayload = {
  id?: string;
  type: string;
  difficulty: number;
  grade: string;
  textbookUnitId: string;
  grammarPointId: string;
  draft: GenDraft;
};

function sanitize(p: EditorPayload): EditorPayload | null {
  if (!TYPE_MAP[p?.type]) return null;
  const d = p.draft;
  if (!d || typeof d !== "object" || !d.content || !d.answer || !d.explanation) return null;
  const str = (s: unknown, max = 20000) => (typeof s === "string" ? s.slice(0, max) : "");
  return {
    id: p.id ? str(p.id, 40) : undefined,
    type: p.type,
    difficulty: Math.max(1, Math.min(5, Number(p.difficulty) || 3)),
    grade: GRADES.includes(p.grade as never) ? p.grade : "",
    textbookUnitId: str(p.textbookUnitId, 40),
    grammarPointId: str(p.grammarPointId, 40),
    draft: {
      passage: d.passage?.body ? { body: str(d.passage.body), translation: str(d.passage.translation) || undefined, vocab: d.passage.vocab } : null,
      content: { ...d.content, instruction: str(d.content.instruction, 500) },
      answer: d.answer,
      explanation: { rationale: str(d.explanation.rationale, 5000), vocab: d.explanation.vocab, translation: str(d.explanation.translation) || undefined },
      issues: [],
    },
  };
}

/** 직접 등록·수정 (선생님이 확인한 문제이므로 바로 승인 상태) */
export async function saveQuestionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  let p: EditorPayload | null = null;
  try {
    p = sanitize(JSON.parse(String(fd.get("payload") ?? "")));
  } catch {
    p = null;
  }
  if (!p) return { error: "문제 내용을 읽지 못했어요." };
  const issues = checkDraft(p.type, p.draft);
  if (issues.length) return { error: issues.join(" ") };
  const unitId = p.textbookUnitId && (await db.query.textbookUnits.findFirst({ where: eq(textbookUnits.id, p.textbookUnitId) })) ? p.textbookUnitId : null;
  const gpId = p.grammarPointId && (await db.query.grammarPoints.findFirst({ where: eq(grammarPoints.id, p.grammarPointId) })) ? p.grammarPointId : null;
  const def = TYPE_MAP[p.type];

  if (p.id) {
    const q = await db.query.questions.findFirst({ where: and(eq(questions.id, p.id), eq(questions.academyId, ctx.academy.id)) });
    if (!q) return { error: "수정할 수 없는 문제예요. (공용 문제는 '복사해서 고치기'를 이용하세요)" };
    let passageId = q.passageId;
    if (p.draft.passage?.body) {
      const own = passageId ? await db.query.passages.findFirst({ where: and(eq(passages.id, passageId), eq(passages.academyId, ctx.academy.id)) }) : null;
      if (own) {
        await db
          .update(passages)
          .set({ body: p.draft.passage.body, translation: p.draft.passage.translation ?? null, vocab: p.draft.passage.vocab ?? null, status: "approved", grade: p.grade || null, textbookUnitId: unitId })
          .where(eq(passages.id, own.id));
      } else {
        passageId = newId();
        await db.insert(passages).values({ id: passageId, scope: "academy", academyId: ctx.academy.id, createdBy: ctx.user.id, body: p.draft.passage.body, translation: p.draft.passage.translation ?? null, vocab: p.draft.passage.vocab ?? null, source: "teacher", grade: p.grade || null, textbookUnitId: unitId });
      }
    } else if (passageId) {
      // 세트 장문(여러 문제가 함께 쓰는 지문)은 그대로 두고, 그 밖의 지문은 떼어 낸다
      const shared = await db.query.passages.findFirst({ where: eq(passages.id, passageId), columns: { parts: true } });
      if (!shared?.parts?.length) passageId = null;
    }
    await db
      .update(questions)
      .set({
        type: p.type,
        format: def.format,
        category: unitId ? "naesin" : def.category,
        difficulty: p.difficulty,
        grade: p.grade || null,
        content: p.draft.content,
        answer: p.draft.answer,
        explanation: p.draft.explanation,
        passageId,
        textbookUnitId: unitId,
        grammarPointId: gpId,
        points: def.points,
        status: "approved",
        updatedAt: new Date(),
      })
      .where(eq(questions.id, q.id));
    revalidatePath("/t/review");
    redirect(`/t/bank?source=academy&saved=${q.id}`);
  }

  const id = await saveDraft(p.draft, {
    type: p.type,
    difficulty: p.difficulty,
    grade: p.grade || null,
    scope: "academy",
    academyId: ctx.academy.id,
    createdBy: ctx.user.id,
    status: "approved",
    source: "teacher",
    textbookUnitId: unitId,
    grammarPointId: gpId,
  });
  if (fd.get("next") === "more") redirect(`/t/questions/new?type=${p.type}&saved=1`);
  redirect(`/t/bank?source=academy&saved=${id}`);
}

/** 공용 문제를 우리 학원 문제로 복사해서 고치기 */
export async function copyQuestionAction(id: string) {
  const ctx = await getTeacherContext();
  const q = await db.query.questions.findFirst({ where: and(eq(questions.id, String(id)), eq(questions.scope, "public"), eq(questions.status, "approved")) });
  if (!q) return { error: "복사할 수 없는 문제예요." };
  const p = q.passageId ? await db.query.passages.findFirst({ where: eq(passages.id, q.passageId) }) : null;
  const newQ = await saveDraft(
    { passage: p && !p.parts?.length ? { body: p.body, translation: p.translation ?? undefined, vocab: p.vocab ?? undefined } : null, content: q.content, answer: q.answer, explanation: q.explanation ?? { rationale: "" }, issues: [] },
    {
      type: q.type,
      difficulty: q.difficulty,
      grade: q.grade,
      scope: "academy",
      academyId: ctx.academy.id,
      createdBy: ctx.user.id,
      status: "pending",
      source: "teacher",
      textbookUnitId: q.textbookUnitId,
      grammarPointId: q.grammarPointId,
      passageId: p?.parts?.length ? p.id : null,
    },
  );
  redirect(`/t/questions/${newQ}/edit`);
}

/** 문제 오류 신고 (선생님·학생 모두) */
export async function reportQuestion(questionId: string, reason: string, detail?: string) {
  const u = await getCurrentUser();
  if (!u) return { error: "로그인이 필요해요." };
  const q = await db.query.questions.findFirst({ where: eq(questions.id, String(questionId)), columns: { id: true } });
  if (!q) return { error: "문제를 찾을 수 없어요." };
  const reasons = ["정답 오류", "해설 오류", "오타·형식", "저작권", "기타"];
  await db.insert(questionReports).values({
    id: newId(),
    questionId: q.id,
    userId: u.id,
    reason: reasons.includes(reason) ? reason : "기타",
    detail: detail ? String(detail).slice(0, 1000) : null,
  });
  return { ok: true, message: "신고했어요. 확인 후 고칠게요. 고마워요!" };
}
