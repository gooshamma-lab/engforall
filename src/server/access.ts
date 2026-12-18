import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { academyMembers, assignments, classes, user, worksheets } from "@/db/schema";
import type { TeacherContext } from "@/lib/session";

export async function worksheetFor(ctx: TeacherContext, id: string) {
  const ws = await db.query.worksheets.findFirst({ where: eq(worksheets.id, id) });
  if (!ws || ws.academyId !== ctx.academy.id) return null;
  return ws;
}

export async function classFor(ctx: TeacherContext, id: string) {
  const c = await db.query.classes.findFirst({ where: eq(classes.id, id) });
  if (!c || c.academyId !== ctx.academy.id) return null;
  return c;
}

export async function assignmentFor(ctx: TeacherContext, id: string) {
  const a = await db.query.assignments.findFirst({ where: eq(assignments.id, id) });
  if (!a || a.academyId !== ctx.academy.id) return null;
  return a;
}

/** 이 학원 소속 학생인지 */
export async function studentFor(ctx: TeacherContext, studentId: string) {
  const m = await db
    .select({ u: user })
    .from(academyMembers)
    .innerJoin(user, eq(user.id, academyMembers.userId))
    .where(and(eq(academyMembers.academyId, ctx.academy.id), eq(academyMembers.userId, studentId), eq(academyMembers.role, "student")))
    .limit(1);
  return m[0]?.u ?? null;
}
