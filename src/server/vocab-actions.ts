"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { submissions, wordLists, words, worksheetItems, worksheets } from "@/db/schema";
import { getStudentContext, getTeacherContext } from "@/lib/session";
import { newId } from "@/lib/ids";
import { parseWordLines } from "@/lib/vocab";
import type { ActionState } from "@/components/forms";
import { buildVocabQuestions, getList } from "./vocab";

export async function createWordList(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const title = String(fd.get("title") ?? "").trim();
  if (!title) return { error: "단어장 이름을 입력해 주세요." };
  const items = parseWordLines(String(fd.get("lines") ?? ""));
  if (items.length < 2) return { error: "단어를 2개 이상, 한 줄에 '단어 - 뜻' 형식으로 입력해 주세요." };
  const id = newId();
  await db.insert(wordLists).values({ id, scope: "academy", academyId: ctx.academy.id, createdBy: ctx.user.id, title: title.slice(0, 60), grade: String(fd.get("grade") ?? "") || null });
  await db.insert(words).values(items.map((w, i) => ({ id: newId(), listId: id, word: w.word, meaning: w.meaning, order: i })));
  redirect(`/t/vocab/${id}?created=${items.length}`);
}

export async function deleteWordList(id: string) {
  const ctx = await getTeacherContext();
  await db.delete(wordLists).where(and(eq(wordLists.id, id), eq(wordLists.academyId, ctx.academy.id)));
  redirect("/t/vocab");
}

function kindOf(fd: FormData) {
  const k = String(fd.get("kind") ?? "mixed");
  return (["meaning", "spelling", "mixed"].includes(k) ? k : "mixed") as "meaning" | "spelling" | "mixed";
}

/** 선생님: 단어 시험지 만들기 → 시험지 화면으로 */
export async function createVocabTest(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const list = await getList(String(fd.get("listId")), [ctx.academy.id]);
  if (!list) return { error: "단어장을 찾을 수 없어요." };
  const count = Math.max(5, Math.min(100, Number(fd.get("count") ?? 20) || 20));
  const qs = await buildVocabQuestions({ listIds: [list.id], kind: kindOf(fd), count, createdBy: ctx.user.id, academyId: ctx.academy.id });
  if (!qs.length) return { error: "단어가 너무 적어요." };
  const wid = newId();
  await db.insert(worksheets).values({
    id: wid,
    academyId: ctx.academy.id,
    createdBy: ctx.user.id,
    title: `단어 시험 · ${list.title}`,
    kind: "vocab",
    questionCount: qs.length,
    totalPoints: qs.length,
  });
  await db.insert(worksheetItems).values(qs.map((q, i) => ({ id: newId(), worksheetId: wid, questionId: q.id, order: i, points: 1 })));
  revalidatePath("/t/worksheets");
  redirect(`/t/worksheets/${wid}?created=1`);
}

/** 학생: 단어장으로 바로 시험 보기 */
export async function studentVocabTest(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getStudentContext();
  const list = await getList(String(fd.get("listId")), ctx.academies.map((a) => a.id));
  if (!list) return { error: "단어장을 찾을 수 없어요." };
  const count = Math.max(5, Math.min(50, Number(fd.get("count") ?? 20) || 20));
  const qs = await buildVocabQuestions({ listIds: [list.id], kind: kindOf(fd), count, createdBy: ctx.user.id, academyId: null });
  if (!qs.length) return { error: "단어가 너무 적어요." };
  const wid = newId();
  await db.insert(worksheets).values({ id: wid, academyId: null, createdBy: ctx.user.id, title: `단어 시험 · ${list.title}`, kind: "practice", questionCount: qs.length, totalPoints: qs.length });
  await db.insert(worksheetItems).values(qs.map((q, i) => ({ id: newId(), worksheetId: wid, questionId: q.id, order: i, points: 1 })));
  const sid = newId();
  await db.insert(submissions).values({ id: sid, worksheetId: wid, studentId: ctx.user.id, mode: "online" });
  redirect(`/solve/${sid}`);
}
