import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { academies, academyMembers, assignmentTargets, assignments, submissions, worksheets } from "@/db/schema";
import type { CurrentUser } from "@/lib/session";

/** 시험지를 볼 수 있는지 + 정답·해설까지 볼 수 있는지 */
export async function worksheetAccess(user: CurrentUser, worksheetId: string) {
  const ws = await db.query.worksheets.findFirst({ where: eq(worksheets.id, worksheetId) });
  if (!ws) return null;
  const academy = ws.academyId ? await db.query.academies.findFirst({ where: eq(academies.id, ws.academyId) }) : null;
  if (user.role === "admin") return { ws, academy, answers: true };
  if (user.role === "teacher" && ws.academyId) {
    const m = await db.query.academyMembers.findFirst({ where: and(eq(academyMembers.academyId, ws.academyId), eq(academyMembers.userId, user.id)) });
    if (m && m.role !== "student") return { ws, academy, answers: true };
  }
  if (user.role === "student") {
    const submitted = await db.query.submissions.findFirst({
      where: and(eq(submissions.worksheetId, ws.id), eq(submissions.studentId, user.id), ne(submissions.status, "in_progress")),
    });
    if (ws.createdBy === user.id) return { ws, academy, answers: !!submitted };
    const target = await db
      .select({ id: assignments.id })
      .from(assignmentTargets)
      .innerJoin(assignments, eq(assignments.id, assignmentTargets.assignmentId))
      .where(and(eq(assignments.worksheetId, ws.id), eq(assignmentTargets.studentId, user.id)))
      .limit(1);
    if (target.length) return { ws, academy, answers: !!submitted };
  }
  return null;
}
