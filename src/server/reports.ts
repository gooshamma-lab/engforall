import "server-only";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { assignmentTargets, assignments, classStudents, classes, dailyActivity, reports, submissions, user, worksheets } from "@/db/schema";
import type { ReportData } from "@/lib/types";
import { newId, newToken } from "@/lib/ids";
import { TYPE_MAP } from "@/lib/question-types";
import { addDays } from "@/lib/dates";
import { predictGrade, typeStats } from "./analytics";

/** KST 날짜 문자열(YYYY-MM-DD) → 그 날 0시(KST)의 Date */
export function kstStart(date: string) {
  return new Date(`${date}T00:00:00+09:00`);
}

export function monthRange(year: number, month: number) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const next = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`;
  return { start, end: addDays(next, -1), label: `${year}년 ${month}월` };
}

async function avgPct(studentId: string, academyId: string, from: Date, to: Date) {
  const [r] = await db
    .select({ avg: sql<number | null>`avg(${submissions.score} / nullif(${submissions.maxScore}, 0)) * 100` })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(
      and(
        eq(submissions.studentId, studentId),
        eq(assignments.academyId, academyId),
        eq(submissions.status, "graded"),
        sql`${submissions.retryOfId} is null`,
        gte(submissions.submittedAt, from),
        lt(submissions.submittedAt, to),
      ),
    );
  return r?.avg != null ? Math.round(r.avg) : null;
}

export async function buildReportData(studentId: string, academy: { id: string; name: string }, start: string, end: string, periodLabel: string): Promise<ReportData> {
  const from = kstStart(start);
  const to = kstStart(addDays(end, 1));
  const days = Math.round((to.getTime() - from.getTime()) / 864e5);
  const prevFrom = new Date(from.getTime() - days * 864e5);

  const st = await db.query.user.findFirst({ where: eq(user.id, studentId) });
  const cls = await db
    .select({ name: classes.name })
    .from(classStudents)
    .innerJoin(classes, eq(classes.id, classStudents.classId))
    .where(and(eq(classStudents.studentId, studentId), eq(classes.academyId, academy.id)))
    .limit(1);

  const hw = await db
    .select({
      total: sql<number>`count(*)::int`,
      done: sql<number>`count(*) filter (where exists (select 1 from ${submissions} s where s.assignment_id = ${outer(assignments.id)} and s.student_id = ${studentId} and s.status <> 'in_progress'))::int`,
    })
    .from(assignmentTargets)
    .innerJoin(assignments, eq(assignments.id, assignmentTargets.assignmentId))
    .where(and(eq(assignmentTargets.studentId, studentId), eq(assignments.academyId, academy.id), gte(assignments.createdAt, from), lt(assignments.createdAt, to)));

  const act = await db
    .select({ solved: sql<number>`coalesce(sum(${dailyActivity.solved}),0)::int`, correct: sql<number>`coalesce(sum(${dailyActivity.correct}),0)::int`, days: sql<number>`count(*)::int` })
    .from(dailyActivity)
    .where(and(eq(dailyActivity.userId, studentId), gte(dailyActivity.date, start), sql`${dailyActivity.date} <= ${end}`));

  const trendRows = await db
    .select({ at: submissions.submittedAt, score: submissions.score, max: submissions.maxScore, title: sql<string>`coalesce(${assignments.title}, ${worksheets.title})` })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .innerJoin(worksheets, eq(worksheets.id, submissions.worksheetId))
    .where(
      and(
        eq(submissions.studentId, studentId),
        eq(assignments.academyId, academy.id),
        eq(submissions.status, "graded"),
        sql`${submissions.retryOfId} is null`,
        gte(submissions.submittedAt, from),
        lt(submissions.submittedAt, to),
      ),
    )
    .orderBy(submissions.submittedAt);

  const types = (await typeStats(studentId, from, to)).filter((t) => t.total > 0);
  const enough = types.filter((t) => t.total >= 3);
  const weak = [...enough].sort((a, b) => a.rate - b.rate).filter((t) => t.rate < 70).slice(0, 3);
  const watch = types.filter((t) => t.total < 3 && t.rate < 70).sort((a, b) => a.rate - b.rate).slice(0, 3);
  const strong = [...enough].sort((a, b) => b.rate - a.rate).filter((t) => t.rate >= 80).slice(0, 3);
  const pred = await predictGrade(studentId);

  return {
    studentName: st?.name ?? "",
    academyName: academy.name,
    className: cls[0]?.name,
    periodLabel,
    assignmentsTotal: hw[0]?.total ?? 0,
    assignmentsDone: hw[0]?.done ?? 0,
    avgScorePct: await avgPct(studentId, academy.id, from, to),
    prevAvgScorePct: await avgPct(studentId, academy.id, prevFrom, from),
    solved: act[0]?.solved ?? 0,
    correctRate: act[0]?.solved ? Math.round((act[0].correct / act[0].solved) * 100) : null,
    studyDays: act[0]?.days ?? 0,
    streak: st?.streak ?? 0,
    byType: types.map((t) => ({ type: t.type, label: TYPE_MAP[t.type]?.label ?? t.type, total: t.total, correct: t.correct })),
    trend: trendRows.map((r) => ({ date: r.at ? r.at.toISOString() : "", title: r.title, pct: r.max ? Math.round(((r.score ?? 0) / r.max) * 100) : 0 })),
    weakTypes: weak.map((w) => w.label),
    watchTypes: watch.map((w) => TYPE_MAP[w.type]?.label ?? w.type),
    strongTypes: strong.map((w) => w.label),
    predictedGrade: pred.grade,
  };
}

export async function createReportRecord(opts: {
  studentId: string;
  academy: { id: string; name: string };
  start: string;
  end: string;
  label: string;
  createdBy: string | null;
  comment?: string | null;
}) {
  const data = await buildReportData(opts.studentId, opts.academy, opts.start, opts.end, opts.label);
  const id = newId();
  await db.insert(reports).values({
    id,
    studentId: opts.studentId,
    academyId: opts.academy.id,
    createdBy: opts.createdBy,
    periodStart: opts.start,
    periodEnd: opts.end,
    token: newToken(),
    teacherComment: opts.comment ?? null,
    data,
  });
  return id;
}
