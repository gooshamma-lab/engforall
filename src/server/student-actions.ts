"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, desc, eq, inArray, isNull, ne, notInArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  academyMembers,
  answers,
  assignmentTargets,
  assignments,
  classStudents,
  classes,
  notifications,
  questions,
  submissions,
  worksheetItems,
  worksheets,
} from "@/db/schema";
import { getStudentContext, type StudentContext } from "@/lib/session";
import { newId } from "@/lib/ids";
import { TYPE_MAP } from "@/lib/question-types";
import type { ActionState } from "@/components/forms";
import { candidates, pickBalanced, shuffle, solvedQuestionIdsForStudent, sortLikeExam } from "./bank";
import { aiGradePending, saveResponses, submitAndGrade, type Responses } from "./grading";
import { wrongQuestionIds } from "./analytics";

/* ───────── 공통 ───────── */

async function ownSubmission(userId: string, id: string) {
  const sub = await db.query.submissions.findFirst({ where: eq(submissions.id, id) });
  if (!sub || sub.studentId !== userId) return null;
  return sub;
}

/** 학생이 풀 수 있는 문제: 공용 + 소속 학원 문제 (승인된 것) */
function studentVisible(ctx: StudentContext): SQL {
  const acIds = ctx.academies.map((a) => a.id);
  return and(
    eq(questions.hidden, false),
    eq(questions.status, "approved"),
    acIds.length ? or(eq(questions.scope, "public"), and(eq(questions.scope, "academy"), inArray(questions.academyId, acIds))) : eq(questions.scope, "public"),
  )!;
}

async function createPracticeSheet(ctx: StudentContext, title: string, ids: { id: string; points: number }[]) {
  const wid = newId();
  await db.insert(worksheets).values({
    id: wid,
    academyId: null,
    createdBy: ctx.user.id,
    title,
    kind: "practice",
    questionCount: ids.length,
    totalPoints: ids.reduce((t, q) => t + q.points, 0),
  });
  await db.insert(worksheetItems).values(ids.map((q, i) => ({ id: newId(), worksheetId: wid, questionId: q.id, order: i, points: q.points })));
  const sid = newId();
  await db.insert(submissions).values({ id: sid, worksheetId: wid, studentId: ctx.user.id, mode: "online" });
  return sid;
}

/* ───────── 반 참여 ───────── */

export async function joinClassByCode(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getStudentContext();
  const code = String(fd.get("code") ?? "").trim().toUpperCase();
  if (!code) return { error: "반 코드를 입력해 주세요." };
  const c = await db.query.classes.findFirst({ where: and(eq(classes.joinCode, code), eq(classes.archived, false)) });
  if (!c) return { error: "코드를 찾을 수 없어요. 선생님께 다시 확인해 주세요." };
  await db.insert(academyMembers).values({ id: newId(), academyId: c.academyId, userId: ctx.user.id, role: "student" }).onConflictDoNothing();
  await db.insert(classStudents).values({ classId: c.id, studentId: ctx.user.id }).onConflictDoNothing();
  revalidatePath("/s", "layout");
  return { ok: true, message: `${c.name}에 들어왔어요!` };
}

/* ───────── 숙제 ───────── */

export async function startAssignment(assignmentId: string, mode: "online" | "paper") {
  const ctx = await getStudentContext();
  const a = await db.query.assignments.findFirst({ where: eq(assignments.id, assignmentId) });
  if (!a) redirect("/s/assignments");
  const target = await db.query.assignmentTargets.findFirst({
    where: and(eq(assignmentTargets.assignmentId, a.id), eq(assignmentTargets.studentId, ctx.user.id)),
  });
  if (!target) redirect("/s/assignments");
  const list = await db
    .select()
    .from(submissions)
    .where(and(eq(submissions.assignmentId, a.id), eq(submissions.studentId, ctx.user.id)))
    .orderBy(desc(submissions.attemptNo));
  const open = list.find((s) => s.status === "in_progress" && !s.retryOfId);
  if (open) {
    if (open.mode !== mode) await db.update(submissions).set({ mode }).where(eq(submissions.id, open.id));
    redirect(`/solve/${open.id}`);
  }
  if (list.some((s) => !s.retryOfId && s.status !== "in_progress")) redirect(`/s/assignments/${a.id}`);
  if (a.status === "closed") redirect(`/s/assignments/${a.id}`);
  const id = newId();
  const now = new Date();
  await db.insert(submissions).values({
    id,
    assignmentId: a.id,
    worksheetId: a.worksheetId,
    studentId: ctx.user.id,
    attemptNo: list.length + 1,
    mode: a.mode === "paper" ? "paper" : a.mode === "online" ? "online" : mode,
    startedAt: now,
    deadlineAt: a.timeLimitMin ? new Date(now.getTime() + a.timeLimitMin * 60_000) : null,
  });
  redirect(`/solve/${id}`);
}

/** 틀린 문제만 다시 풀기 (점수는 첫 제출 기준 유지) */
export async function retryWrong(submissionId: string) {
  const ctx = await getStudentContext();
  const sub = await ownSubmission(ctx.user.id, submissionId);
  if (!sub) redirect("/s");
  if (sub.assignmentId) {
    const a = await db.query.assignments.findFirst({ where: eq(assignments.id, sub.assignmentId) });
    if (a && !a.allowRetry) redirect(`/s/results/${sub.id}`);
  }
  const open = await db.query.submissions.findFirst({
    where: and(eq(submissions.retryOfId, sub.id), eq(submissions.status, "in_progress")),
  });
  if (open) redirect(`/solve/${open.id}`);
  const wrong = await db
    .select({ qid: answers.questionId, maxScore: answers.maxScore })
    .from(answers)
    .where(and(eq(answers.submissionId, sub.id), eq(answers.isCorrect, false)));
  if (!wrong.length) redirect(`/s/results/${sub.id}`);
  const id = newId();
  const count = await db.select({ n: sql<number>`count(*)::int` }).from(submissions).where(eq(submissions.retryOfId, sub.id));
  await db.insert(submissions).values({
    id,
    assignmentId: sub.assignmentId,
    worksheetId: sub.worksheetId,
    studentId: ctx.user.id,
    attemptNo: sub.attemptNo + 1 + (count[0]?.n ?? 0),
    retryOfId: sub.id,
    mode: "online",
  });
  // 다시 풀 문항만 미리 만들어 둔다 (풀이 화면이 이 문항만 보여줌)
  await db.insert(answers).values(wrong.map((w) => ({ id: newId(), submissionId: id, questionId: w.qid, maxScore: w.maxScore })));
  redirect(`/solve/${id}`);
}

/* ───────── 풀이 ───────── */

export async function saveDraft(submissionId: string, responses: Responses): Promise<{ ok: boolean }> {
  const ctx = await getStudentContext();
  const sub = await ownSubmission(ctx.user.id, submissionId);
  if (!sub || sub.status !== "in_progress") return { ok: false };
  await saveResponses(submissionId, responses);
  return { ok: true };
}

export async function submitSolve(submissionId: string, responses: Responses): Promise<{ ok: boolean; error?: string }> {
  const ctx = await getStudentContext();
  const sub = await ownSubmission(ctx.user.id, submissionId);
  if (!sub) return { ok: false, error: "제출할 수 없어요." };
  if (sub.status === "in_progress") {
    let questionIds: string[] | undefined;
    if (sub.retryOfId) {
      const rows = await db.select({ q: answers.questionId }).from(answers).where(eq(answers.submissionId, sub.id));
      questionIds = rows.map((r) => r.q);
    }
    const graded = await submitAndGrade(sub.id, responses, { questionIds });
    if (graded && graded.pendingCount > 0) after(() => aiGradePending(sub.id));
    if (sub.assignmentId && !sub.retryOfId) {
      const a = await db.query.assignments.findFirst({ where: eq(assignments.id, sub.assignmentId), columns: { createdBy: true, title: true } });
      if (a && graded?.pendingCount) {
        await db.insert(notifications).values({
          id: newId(),
          userId: a.createdBy,
          type: "submitted",
          title: `${ctx.user.name} 학생이 제출했어요`,
          body: `${a.title} · 서술형 채점 대기 ${graded.pendingCount}개`,
          link: `/t/assignments/${sub.assignmentId}/grade`,
        });
      }
    }
  }
  return { ok: true };
}

/* ───────── 자습 ───────── */

export async function startPractice(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getStudentContext();
  if (!ctx.selfStudyAllowed) return { error: "학원에서 자습을 꺼 두었어요." };
  const types = fd.getAll("type").map(String).filter((t) => TYPE_MAP[t]);
  const category = String(fd.get("category") ?? "");
  const diff = fd.getAll("d").map(Number).filter((d) => d >= 1 && d <= 5);
  const count = Math.max(3, Math.min(30, Number(fd.get("count") ?? 10) || 10));
  const conds: SQL[] = [studentVisible(ctx)];
  if (types.length) conds.push(inArray(questions.type, types));
  else if (category) conds.push(eq(questions.category, category));
  if (diff.length) conds.push(inArray(questions.difficulty, diff));
  if (ctx.user.birthYear) {
    // 학년 필터는 강제하지 않음 (문제 수가 적을 수 있어서)
  }
  const solved = fd.get("fresh") === "on" ? await solvedQuestionIdsForStudent(ctx.user.id) : [];
  let pool = await candidates(and(...conds)!, solved);
  if (pool.length < count && solved.length) pool = await candidates(and(...conds)!);
  if (!pool.length) return { error: "조건에 맞는 문제가 없어요. 조건을 넓혀 보세요." };
  const picked = sortLikeExam(pickBalanced(pool, count, types.length ? types : undefined));
  const label = types.length === 1 ? TYPE_MAP[types[0]].label : category === "mock" ? "모의고사 유형" : category === "naesin" ? "내신" : category === "grammar" ? "문법" : "섞어서";
  const sid = await createPracticeSheet(ctx, `자습 · ${label} ${picked.length}문제`, picked);
  redirect(`/solve/${sid}`);
}

/** 오답노트에서 다시 풀기 */
export async function practiceWrong(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getStudentContext();
  const type = String(fd.get("type") ?? "");
  let ids = await wrongQuestionIds(ctx.user.id, { limit: 300 });
  if (type) {
    const rows = await db.select({ id: questions.id }).from(questions).where(and(inArray(questions.id, ids.length ? ids : ["-"]), eq(questions.type, type)));
    const set = new Set(rows.map((r) => r.id));
    ids = ids.filter((i) => set.has(i));
  }
  ids = ids.slice(0, 20);
  if (!ids.length) return { error: "다시 풀 오답이 없어요." };
  const rows = await db.select({ id: questions.id, type: questions.type, passageId: questions.passageId, points: questions.points }).from(questions).where(inArray(questions.id, ids));
  const sid = await createPracticeSheet(ctx, `오답 다시 풀기 ${rows.length}문제`, sortLikeExam(rows));
  redirect(`/solve/${sid}`);
}

/** 틀린 문제와 같은 유형의 쌍둥이 문제 (다른 지문) */
export async function practiceTwins(submissionId: string) {
  const ctx = await getStudentContext();
  const sub = await ownSubmission(ctx.user.id, submissionId);
  if (!sub) redirect("/s");
  const wrong = await db
    .select({ qid: answers.questionId, type: questions.type, difficulty: questions.difficulty, passageId: questions.passageId })
    .from(answers)
    .innerJoin(questions, eq(questions.id, answers.questionId))
    .where(and(eq(answers.submissionId, sub.id), eq(answers.isCorrect, false)));
  if (!wrong.length) redirect(`/s/results/${sub.id}`);
  const solved = await solvedQuestionIdsForStudent(ctx.user.id);
  const exclude = new Set([...solved, ...wrong.map((w) => w.qid)]);
  const picked: { id: string; type: string; passageId: string | null; points: number }[] = [];
  for (const w of wrong) {
    const pool = await db
      .select({ id: questions.id, type: questions.type, passageId: questions.passageId, points: questions.points, difficulty: questions.difficulty })
      .from(questions)
      .where(
        and(
          studentVisible(ctx),
          eq(questions.type, w.type),
          exclude.size ? notInArray(questions.id, [...exclude]) : undefined,
          w.passageId ? or(isNull(questions.passageId), ne(questions.passageId, w.passageId)) : undefined,
        ),
      )
      .limit(30);
    const best = shuffle(pool).sort((a, b) => Math.abs(a.difficulty - w.difficulty) - Math.abs(b.difficulty - w.difficulty))[0];
    if (best) {
      picked.push(best);
      exclude.add(best.id);
    }
  }
  if (!picked.length) redirect(`/s/results/${sub.id}?twins=none`);
  const sid = await createPracticeSheet(ctx, `쌍둥이 문제 ${picked.length}문제`, sortLikeExam(picked));
  redirect(`/solve/${sid}`);
}
