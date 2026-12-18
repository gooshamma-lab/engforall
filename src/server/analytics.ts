import "server-only";
import { and, asc, desc, eq, gte, isNotNull, lt, ne, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { answers, assignments, dailyActivity, grammarPoints, questions, submissions, textbookUnits, textbooks, worksheets } from "@/db/schema";
import { MOCK_EXAM_SLOTS, MOCK_READING_MAX, MOCK_THREE_POINT_NOS, QUESTION_TYPES, TYPE_MAP, gradeFromScore100 } from "@/lib/question-types";
import { addDays, kstDate } from "@/lib/dates";

export type TypeStat = { type: string; label: string; group: string; total: number; correct: number; rate: number };

function answerScope(studentId: string, since?: Date, until?: Date): SQL[] {
  const w: SQL[] = [eq(submissions.studentId, studentId), ne(submissions.status, "in_progress"), isNotNull(answers.isCorrect)];
  if (since) w.push(gte(submissions.submittedAt, since));
  if (until) w.push(lt(submissions.submittedAt, until));
  return w;
}

/** 유형별 정답률 */
export async function typeStats(studentId: string, since?: Date, until?: Date): Promise<TypeStat[]> {
  const rows = await db
    .select({
      type: questions.type,
      total: sql<number>`count(*)::int`,
      correct: sql<number>`sum(case when ${answers.isCorrect} then 1 else 0 end)::int`,
    })
    .from(answers)
    .innerJoin(submissions, eq(submissions.id, answers.submissionId))
    .innerJoin(questions, eq(questions.id, answers.questionId))
    .where(and(...answerScope(studentId, since, until)))
    .groupBy(questions.type);
  const order = new Map(QUESTION_TYPES.map((t, i) => [t.code, i]));
  return rows
    .map((r) => ({
      type: r.type,
      label: TYPE_MAP[r.type]?.label ?? r.type,
      group: TYPE_MAP[r.type]?.group ?? "기타",
      total: r.total,
      correct: r.correct,
      rate: r.total ? (r.correct / r.total) * 100 : 0,
    }))
    .sort((a, b) => (order.get(a.type) ?? 99) - (order.get(b.type) ?? 99));
}

/** 문법 항목·교과서 단원별 정답률 */
export async function topicStats(studentId: string, since?: Date) {
  const grammar = await db
    .select({
      id: grammarPoints.id,
      name: grammarPoints.name,
      total: sql<number>`count(*)::int`,
      correct: sql<number>`sum(case when ${answers.isCorrect} then 1 else 0 end)::int`,
    })
    .from(answers)
    .innerJoin(submissions, eq(submissions.id, answers.submissionId))
    .innerJoin(questions, eq(questions.id, answers.questionId))
    .innerJoin(grammarPoints, eq(grammarPoints.id, questions.grammarPointId))
    .where(and(...answerScope(studentId, since)))
    .groupBy(grammarPoints.id, grammarPoints.name);
  const units = await db
    .select({
      id: textbookUnits.id,
      name: sql<string>`${textbooks.title} || ' · ' || ${textbookUnits.title}`,
      total: sql<number>`count(*)::int`,
      correct: sql<number>`sum(case when ${answers.isCorrect} then 1 else 0 end)::int`,
    })
    .from(answers)
    .innerJoin(submissions, eq(submissions.id, answers.submissionId))
    .innerJoin(questions, eq(questions.id, answers.questionId))
    .innerJoin(textbookUnits, eq(textbookUnits.id, questions.textbookUnitId))
    .innerJoin(textbooks, eq(textbooks.id, textbookUnits.textbookId))
    .where(and(...answerScope(studentId, since)))
    .groupBy(textbookUnits.id, textbookUnits.title, textbooks.title);
  const withRate = <T extends { total: number; correct: number }>(x: T) => ({ ...x, rate: x.total ? (x.correct / x.total) * 100 : 0 });
  return { grammar: grammar.map(withRate).sort((a, b) => a.rate - b.rate), units: units.map(withRate).sort((a, b) => a.rate - b.rate) };
}

/** 성적 추이 (채점 완료된 첫 제출) */
export async function scoreTrend(studentId: string, limit = 20) {
  const rows = await db
    .select({
      id: submissions.id,
      at: submissions.submittedAt,
      score: submissions.score,
      maxScore: submissions.maxScore,
      title: sql<string>`coalesce(${assignments.title}, ${worksheets.title})`,
      kind: worksheets.kind,
    })
    .from(submissions)
    .innerJoin(worksheets, eq(worksheets.id, submissions.worksheetId))
    .leftJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(and(eq(submissions.studentId, studentId), eq(submissions.status, "graded"), sql`${submissions.retryOfId} is null`, ne(worksheets.kind, "practice")))
    .orderBy(desc(submissions.submittedAt))
    .limit(limit);
  return rows
    .reverse()
    .map((r) => ({ ...r, pct: r.maxScore ? ((r.score ?? 0) / r.maxScore) * 100 : 0 }));
}

/**
 * 예상 등급: 모의고사 유형별 정답률을 실전 28문항 배점에 대입.
 * 듣기(37점)는 독해와 같은 정답률이라고 가정해 100점으로 환산한다.
 */
export async function predictGrade(studentId: string) {
  const stats = await typeStats(studentId);
  const mock = stats.filter((s) => TYPE_MAP[s.type]?.category === "mock");
  const answered = mock.reduce((t, s) => t + s.total, 0);
  if (answered < 20) return { grade: null as number | null, reading: null as number | null, answered, needed: 20 };
  const overall = mock.reduce((t, s) => t + s.correct, 0) / answered;
  const rate = new Map(mock.map((s) => [s.type, s.total >= 2 ? s.correct / s.total : (s.correct + overall * 2) / (s.total + 2)]));
  let expected = 0;
  for (const slot of MOCK_EXAM_SLOTS) expected += (MOCK_THREE_POINT_NOS.has(slot.no) ? 3 : 2) * (rate.get(slot.type) ?? overall);
  const reading = Math.round(expected * 10) / 10;
  const score100 = (expected / MOCK_READING_MAX) * 100;
  return { grade: gradeFromScore100(score100), reading, answered, needed: 20, score100: Math.round(score100) };
}

/** 최근 학습 달력 (일자별 푼 문제 수) */
export async function activityCalendar(studentId: string, days = 28) {
  const from = addDays(kstDate(), -(days - 1));
  const rows = await db
    .select()
    .from(dailyActivity)
    .where(and(eq(dailyActivity.userId, studentId), gte(dailyActivity.date, from)))
    .orderBy(asc(dailyActivity.date));
  const map = new Map(rows.map((r) => [r.date, r]));
  return Array.from({ length: days }, (_, i) => {
    const d = addDays(from, i);
    return { date: d, solved: map.get(d)?.solved ?? 0, correct: map.get(d)?.correct ?? 0 };
  });
}

/** 오답노트: 가장 최근 결과가 오답인 문제 (최근 순). 다시 맞히면 빠진다. */
export async function wrongQuestionIds(studentId: string, opts: { since?: Date; limit?: number } = {}) {
  const since = opts.since ? sql`and s.submitted_at >= ${opts.since.toISOString()}` : sql``;
  const rows = await db.execute<{ qid: string }>(sql`
    select qid from (
      select distinct on (a.question_id) a.question_id as qid, a.is_correct, s.submitted_at
      from ${answers} a join ${submissions} s on s.id = a.submission_id
      where s.student_id = ${studentId} and s.status <> 'in_progress' and a.is_correct is not null ${since}
      order by a.question_id, s.submitted_at desc
    ) t
    where t.is_correct = false
    order by t.submitted_at desc
    limit ${opts.limit ?? 200}`);
  return rows.map((r) => r.qid);
}
