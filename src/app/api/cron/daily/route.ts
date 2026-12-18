import { and, eq, gt, inArray, lt, ne } from "drizzle-orm";
import { db } from "@/db";
import { assignmentTargets, assignments, submissions } from "@/db/schema";
import { fmtDate } from "@/lib/dates";
import { cronAuthorized } from "@/server/cron-auth";
import { notify } from "@/server/notify";

/** 매일 저녁: 24시간 안에 마감인데 아직 안 낸 숙제 알림 */
async function run(req: Request) {
  if (!cronAuthorized(req)) return new Response("Unauthorized", { status: 401 });
  const now = new Date();
  const soon = new Date(now.getTime() + 24 * 36e5);
  const due = await db
    .select({ id: assignments.id, title: assignments.title, dueAt: assignments.dueAt })
    .from(assignments)
    .where(and(eq(assignments.status, "active"), gt(assignments.dueAt, now), lt(assignments.dueAt, soon)));
  let sent = 0;
  for (const a of due) {
    const targets = await db.select({ id: assignmentTargets.studentId }).from(assignmentTargets).where(eq(assignmentTargets.assignmentId, a.id));
    if (!targets.length) continue;
    const done = await db
      .select({ id: submissions.studentId })
      .from(submissions)
      .where(and(eq(submissions.assignmentId, a.id), inArray(submissions.studentId, targets.map((t) => t.id)), ne(submissions.status, "in_progress")));
    const doneSet = new Set(done.map((d) => d.id));
    const left = targets.map((t) => t.id).filter((id) => !doneSet.has(id));
    if (!left.length) continue;
    await notify(left, { type: "reminder", title: `내일까지 숙제: ${a.title}`, body: a.dueAt ? `${fmtDate(a.dueAt, true)} 마감` : undefined, link: `/s/assignments/${a.id}` });
    sent += left.length;
  }
  return Response.json({ ok: true, assignments: due.length, sent });
}

export const GET = run;
export const POST = run;
