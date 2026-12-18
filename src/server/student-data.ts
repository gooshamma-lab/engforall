import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { assignmentTargets, assignments, classes, submissions, worksheets } from "@/db/schema";

export type MyAssignment = {
  id: string;
  title: string;
  className: string | null;
  kind: string;
  dueAt: Date | null;
  createdAt: Date;
  timeLimitMin: number | null;
  closed: boolean;
  questionCount: number;
  /** todo: 안 함 · doing: 푸는 중 · pending: 채점 대기 · done: 채점 완료 */
  state: "todo" | "doing" | "pending" | "done";
  firstSubmissionId: string | null;
  score: number | null;
  maxScore: number | null;
  late: boolean;
};

export async function myAssignments(studentId: string, limit = 100): Promise<MyAssignment[]> {
  const rows = await db
    .select({ a: assignments, className: classes.name, questionCount: worksheets.questionCount })
    .from(assignmentTargets)
    .innerJoin(assignments, eq(assignments.id, assignmentTargets.assignmentId))
    .innerJoin(worksheets, eq(worksheets.id, assignments.worksheetId))
    .leftJoin(classes, eq(classes.id, assignments.classId))
    .where(eq(assignmentTargets.studentId, studentId))
    .orderBy(desc(assignments.createdAt))
    .limit(limit);
  if (!rows.length) return [];
  const subs = await db
    .select()
    .from(submissions)
    .where(and(eq(submissions.studentId, studentId), inArray(submissions.assignmentId, rows.map((r) => r.a.id))));
  return rows.map(({ a, className, questionCount }) => {
    const mine = subs.filter((s) => s.assignmentId === a.id && !s.retryOfId);
    const done = mine.find((s) => s.status !== "in_progress");
    const doing = mine.find((s) => s.status === "in_progress");
    return {
      id: a.id,
      title: a.title,
      className,
      kind: a.kind,
      dueAt: a.dueAt,
      createdAt: a.createdAt,
      timeLimitMin: a.timeLimitMin,
      closed: a.status === "closed",
      questionCount,
      state: done ? (done.status === "graded" ? "done" : "pending") : doing ? "doing" : "todo",
      firstSubmissionId: done?.id ?? doing?.id ?? null,
      score: done?.score ?? null,
      maxScore: done?.maxScore ?? null,
      late: done?.late ?? false,
    };
  });
}
