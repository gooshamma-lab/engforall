import "server-only";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { answers, assignments, dailyActivity, questions, submissions, user, worksheetItems } from "@/db/schema";
import { newId } from "@/lib/ids";
import { addDays, kstDate } from "@/lib/dates";
import { gradeResponse, hasResponse } from "@/lib/grading";
import type { AnswerResponse, QuestionAnswer } from "@/lib/types";
import { gradeEssay } from "./ai/essay";

export type Responses = Record<string, AnswerResponse>;

/** 응답 임시 저장 (채점하지 않음) */
export async function saveResponses(submissionId: string, responses: Responses) {
  const entries = Object.entries(responses);
  if (!entries.length) return;
  const items = await db
    .select({ questionId: worksheetItems.questionId, points: worksheetItems.points })
    .from(worksheetItems)
    .innerJoin(submissions, eq(submissions.worksheetId, worksheetItems.worksheetId))
    .where(eq(submissions.id, submissionId));
  const pts = new Map(items.map((i) => [i.questionId, i.points]));
  for (const [questionId, response] of entries) {
    if (!pts.has(questionId)) continue;
    await db
      .insert(answers)
      .values({ id: newId(), submissionId, questionId, response, maxScore: pts.get(questionId)! })
      .onConflictDoUpdate({ target: [answers.submissionId, answers.questionId], set: { response, updatedAt: new Date() } });
  }
}

/**
 * 제출 + 자동 채점.
 * questionIds 를 주면 그 문제만 채점 대상 (오답 다시 풀기).
 */
export async function submitAndGrade(submissionId: string, responses: Responses, opts: { questionIds?: string[] } = {}) {
  const sub = await db.query.submissions.findFirst({ where: eq(submissions.id, submissionId) });
  if (!sub) throw new Error("submission not found");
  if (sub.status !== "in_progress") return sub;

  let items = await db
    .select({ questionId: worksheetItems.questionId, points: worksheetItems.points, answer: questions.answer, format: questions.format })
    .from(worksheetItems)
    .innerJoin(questions, eq(questions.id, worksheetItems.questionId))
    .where(eq(worksheetItems.worksheetId, sub.worksheetId));
  if (opts.questionIds) {
    const only = new Set(opts.questionIds);
    items = items.filter((i) => only.has(i.questionId));
  }

  let solved = 0;
  let correct = 0;
  const firstAttempt = sub.attemptNo === 1 && !sub.retryOfId;
  for (const it of items) {
    const response = responses[it.questionId] ?? null;
    const g = gradeResponse(it.answer as QuestionAnswer, response, it.points);
    await db
      .insert(answers)
      .values({
        id: newId(),
        submissionId,
        questionId: it.questionId,
        response,
        isCorrect: g.isCorrect,
        score: g.score,
        maxScore: g.maxScore,
        gradedBy: g.isCorrect === null ? null : "auto",
        confirmed: g.isCorrect !== null,
      })
      .onConflictDoUpdate({
        target: [answers.submissionId, answers.questionId],
        set: { response, isCorrect: g.isCorrect, score: g.score, maxScore: g.maxScore, gradedBy: g.isCorrect === null ? null : "auto", confirmed: g.isCorrect !== null, updatedAt: new Date() },
      });
    if (hasResponse(response)) solved++;
    if (g.isCorrect) correct++;
    // 문항 정답률 통계는 첫 응시만 반영
    if (firstAttempt && g.isCorrect !== null) {
      await db
        .update(questions)
        .set({ attempts: sql`${questions.attempts} + 1`, corrects: sql`${questions.corrects} + ${g.isCorrect ? 1 : 0}` })
        .where(eq(questions.id, it.questionId));
    }
  }

  // 지각 = 숙제 마감일 이후 제출 (선생님이 대신 입력한 답안은 제외)
  const now = new Date();
  let late = false;
  if (sub.assignmentId && sub.mode !== "teacher") {
    const asg = await db.query.assignments.findFirst({ where: eq(assignments.id, sub.assignmentId), columns: { dueAt: true } });
    late = !!asg?.dueAt && now.getTime() > asg.dueAt.getTime();
  }
  await db.update(submissions).set({ status: "submitted", submittedAt: now, late }).where(eq(submissions.id, submissionId));
  const updated = await recomputeSubmission(submissionId);
  await recordActivity(sub.studentId, solved, correct);
  return updated;
}

/** 점수 합계 다시 계산. 채점 대기 문항이 없으면 graded */
export async function recomputeSubmission(submissionId: string) {
  const rows = await db.select().from(answers).where(eq(answers.submissionId, submissionId));
  const score = rows.reduce((s, r) => s + (r.score ?? 0), 0);
  const maxScore = rows.reduce((s, r) => s + r.maxScore, 0);
  const pending = rows.filter((r) => r.isCorrect === null).length;
  const correctCount = rows.filter((r) => r.isCorrect).length;
  const sub = await db.query.submissions.findFirst({ where: eq(submissions.id, submissionId) });
  const status = sub?.status === "in_progress" ? "in_progress" : pending ? "submitted" : "graded";
  const [u] = await db
    .update(submissions)
    .set({ score, maxScore, pendingCount: pending, correctCount, totalCount: rows.length, status })
    .where(eq(submissions.id, submissionId))
    .returning();
  return u;
}

/** 서술형 AI 1차 채점 → 선생님 확정 대기 (자습이면 바로 확정) */
export async function aiGradePending(submissionId: string) {
  const sub = await db.query.submissions.findFirst({ where: eq(submissions.id, submissionId) });
  if (!sub) return;
  const pending = await db
    .select({ a: answers, q: questions })
    .from(answers)
    .innerJoin(questions, eq(questions.id, answers.questionId))
    .where(and(eq(answers.submissionId, submissionId), isNull(answers.isCorrect), isNull(answers.aiScore)));
  for (const { a, q } of pending) {
    const ans = q.answer as QuestionAnswer;
    if (ans.type !== "essay") continue;
    const g = await gradeEssay(q.content, ans, a.response?.essay ?? "", a.maxScore);
    const selfStudy = !sub.assignmentId;
    await db
      .update(answers)
      .set({
        aiScore: g.score,
        aiFeedback: g.feedback,
        gradedBy: g.by === "ai" ? "ai" : "rule",
        ...(selfStudy ? { score: g.score, isCorrect: g.score >= a.maxScore } : {}),
        updatedAt: new Date(),
      })
      .where(eq(answers.id, a.id));
  }
  await recomputeSubmission(submissionId);
}

/** 선생님 점수 확정 */
export async function confirmAnswer(answerId: string, score: number, feedback: string | null, teacherId: string) {
  const a = await db.query.answers.findFirst({ where: eq(answers.id, answerId) });
  if (!a) return null;
  const s = Math.max(0, Math.min(a.maxScore, Math.round(score * 2) / 2));
  await db
    .update(answers)
    .set({ score: s, isCorrect: s >= a.maxScore, confirmed: true, gradedBy: `teacher:${teacherId}`, aiFeedback: feedback ?? a.aiFeedback, updatedAt: new Date() })
    .where(eq(answers.id, answerId));
  return recomputeSubmission(a.submissionId);
}

/** 학습 기록: 오늘 푼 문제 수, 연속 학습일, 포인트 */
export async function recordActivity(userId: string, solved: number, correct: number) {
  if (solved <= 0) return;
  const today = kstDate();
  const earned = solved + correct * 2;
  await db
    .insert(dailyActivity)
    .values({ userId, date: today, solved, correct, points: earned })
    .onConflictDoUpdate({
      target: [dailyActivity.userId, dailyActivity.date],
      set: {
        solved: sql`${dailyActivity.solved} + ${solved}`,
        correct: sql`${dailyActivity.correct} + ${correct}`,
        points: sql`${dailyActivity.points} + ${earned}`,
      },
    });
  const u = await db.query.user.findFirst({ where: eq(user.id, userId), columns: { streak: true, bestStreak: true, lastActiveDate: true } });
  if (!u) return;
  let streak = u.streak;
  if (u.lastActiveDate !== today) streak = u.lastActiveDate === addDays(today, -1) ? streak + 1 : 1;
  await db
    .update(user)
    .set({ streak, bestStreak: Math.max(u.bestStreak, streak), lastActiveDate: today, points: sql`${user.points} + ${earned}` })
    .where(eq(user.id, userId));
}

/** 같은 학생의 여러 제출에서 문항별 최신 결과 */
export async function latestAnswersFor(submissionIds: string[]) {
  if (!submissionIds.length) return [];
  return db.select().from(answers).where(inArray(answers.submissionId, submissionIds));
}
