"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { answers, assignmentTargets, assignments, classStudents, notifications, submissions } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { newId } from "@/lib/ids";
import { fmtDate, parseKstLocal } from "@/lib/dates";
import type { AnswerResponse } from "@/lib/types";
import type { ActionState } from "@/components/forms";
import { assignmentFor, classFor, studentFor, worksheetFor } from "./access";
import { notify } from "./notify";
import { aiGradePending, confirmAnswer, submitAndGrade } from "./grading";

export async function createAssignment(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const ws = await worksheetFor(ctx, String(fd.get("worksheetId")));
  if (!ws) return { error: "시험지를 찾을 수 없어요." };
  if (!ws.questionCount) return { error: "문제가 없는 시험지는 낼 수 없어요." };
  const classIds = fd.getAll("classId").map(String);
  if (!classIds.length) return { error: "숙제를 받을 반을 하나 이상 골라 주세요." };

  const title = String(fd.get("title") ?? "").trim() || ws.title;
  const dueAt = parseKstLocal(String(fd.get("dueAt") ?? ""));
  if (dueAt && dueAt.getTime() < Date.now()) return { error: "마감일이 지났어요. 다시 골라 주세요." };
  const tl = Number(fd.get("timeLimitMin") ?? 0);
  const timeLimitMin = Number.isFinite(tl) && tl > 0 ? Math.min(300, Math.round(tl)) : null;
  const allowRetry = fd.get("allowRetry") === "on";
  const mode = ["online", "paper", "both"].includes(String(fd.get("mode"))) ? String(fd.get("mode")) : "both";
  const kind = ws.kind === "mock" ? "mock" : ws.kind === "clinic" ? "clinic" : ws.kind === "vocab" ? "vocab" : "homework";

  const createdIds: string[] = [];
  for (const classId of classIds) {
    const c = await classFor(ctx, classId);
    if (!c) continue;
    const members = await db.select({ id: classStudents.studentId }).from(classStudents).where(eq(classStudents.classId, c.id));
    const picked = new Set(fd.getAll(`s_${c.id}`).map(String));
    const targets = members.map((m) => m.id).filter((id) => !picked.size || picked.has(id));
    if (!targets.length) continue;
    const id = newId();
    await db.insert(assignments).values({
      id,
      academyId: ctx.academy.id,
      worksheetId: ws.id,
      classId: c.id,
      title,
      kind,
      createdBy: ctx.user.id,
      dueAt,
      timeLimitMin,
      allowRetry,
      mode,
    });
    await db.insert(assignmentTargets).values(targets.map((studentId) => ({ assignmentId: id, studentId })));
    createdIds.push(id);
    await notify(targets, {
      type: "assignment",
      title: `새 숙제: ${title}`,
      body: `${ws.questionCount}문항${dueAt ? ` · ${fmtDate(dueAt, true)}까지` : ""}`,
      link: `/s/assignments/${id}`,
    });
  }
  if (!createdIds.length) return { error: "선택한 반에 학생이 없어요. 먼저 학생을 추가해 주세요." };
  revalidatePath("/t/assignments");
  redirect(createdIds.length === 1 ? `/t/assignments/${createdIds[0]}?created=1` : `/t/assignments?created=${createdIds.length}`);
}

export async function setAssignmentStatus(id: string, status: "active" | "closed") {
  const ctx = await getTeacherContext();
  const a = await assignmentFor(ctx, id);
  if (!a) return;
  await db.update(assignments).set({ status }).where(eq(assignments.id, a.id));
  revalidatePath(`/t/assignments/${a.id}`);
}

export async function updateAssignment(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const a = await assignmentFor(ctx, String(fd.get("id")));
  if (!a) return { error: "숙제를 찾을 수 없어요." };
  const title = String(fd.get("title") ?? "").trim() || a.title;
  const dueAt = parseKstLocal(String(fd.get("dueAt") ?? ""));
  const tl = Number(fd.get("timeLimitMin") ?? 0);
  await db
    .update(assignments)
    .set({
      title,
      dueAt,
      timeLimitMin: Number.isFinite(tl) && tl > 0 ? Math.min(300, Math.round(tl)) : null,
      allowRetry: fd.get("allowRetry") === "on",
      status: dueAt && dueAt.getTime() > Date.now() ? "active" : a.status,
    })
    .where(eq(assignments.id, a.id));
  revalidatePath(`/t/assignments/${a.id}`);
  return { ok: true, message: "저장했어요." };
}

export async function deleteAssignment(id: string) {
  const ctx = await getTeacherContext();
  const a = await assignmentFor(ctx, id);
  if (!a) return;
  await db.delete(assignments).where(eq(assignments.id, a.id));
  redirect("/t/assignments");
}

/** 아직 안 낸 학생에게 다시 알림 */
export async function remindAssignment(id: string): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const a = await assignmentFor(ctx, id);
  if (!a) return { error: "숙제를 찾을 수 없어요." };
  const targets = await db.select({ id: assignmentTargets.studentId }).from(assignmentTargets).where(eq(assignmentTargets.assignmentId, a.id));
  const done = await db
    .select({ id: submissions.studentId })
    .from(submissions)
    .where(and(eq(submissions.assignmentId, a.id), inArray(submissions.status, ["submitted", "graded"])));
  const doneSet = new Set(done.map((d) => d.id));
  const left = targets.map((t) => t.id).filter((sid) => !doneSet.has(sid));
  if (!left.length) return { ok: true, message: "모든 학생이 제출했어요." };
  await notify(left, {
    type: "reminder",
    title: `숙제를 잊지 마세요: ${a.title}`,
    body: a.dueAt ? `${fmtDate(a.dueAt, true)}까지` : undefined,
    link: `/s/assignments/${a.id}`,
  });
  return { ok: true, message: `${left.length}명에게 알림을 보냈어요.` };
}

/** 서술형 점수 확정 */
export async function confirmScoreAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const answerId = String(fd.get("answerId"));
  const row = await db
    .select({ a: answers, s: submissions, asg: assignments })
    .from(answers)
    .innerJoin(submissions, eq(submissions.id, answers.submissionId))
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(eq(answers.id, answerId))
    .limit(1);
  const r = row[0];
  if (!r || r.asg.academyId !== ctx.academy.id) return { error: "답안을 찾을 수 없어요." };
  const score = Number(fd.get("score"));
  if (!Number.isFinite(score)) return { error: "점수를 입력해 주세요." };
  const feedback = String(fd.get("feedback") ?? "").trim() || null;
  const updated = await confirmAnswer(answerId, score, feedback, ctx.user.id);
  if (updated?.status === "graded") await notifyGraded(r.asg.id, r.asg.title);
  revalidatePath(`/t/assignments/${r.asg.id}`);
  revalidatePath(`/t/assignments/${r.asg.id}/grade`);
  return { ok: true, message: "확정했어요." };
}

/** 종이로 푼 숙제의 답을 선생님이 대신 입력 */
export async function enterPaperAnswers(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const a = await assignmentFor(ctx, String(fd.get("assignmentId")));
  if (!a) return { error: "숙제를 찾을 수 없어요." };
  const st = await studentFor(ctx, String(fd.get("studentId")));
  if (!st) return { error: "학생을 찾을 수 없어요." };
  const responses: Record<string, AnswerResponse> = {};
  for (const [k, v] of fd.entries()) {
    const m = /^(c|t|e)_(.+?)(?:_(\d+))?$/.exec(k);
    if (!m || typeof v !== "string" || !v.trim()) continue;
    const [, kind, qid, idx] = m;
    const r = (responses[qid] ??= {});
    if (kind === "c") r.choice = Number(v);
    else if (kind === "e") r.essay = v;
    else {
      r.texts ??= [];
      r.texts[Number(idx ?? 0)] = v;
    }
  }
  const prev = await db
    .select({ n: submissions.attemptNo })
    .from(submissions)
    .where(and(eq(submissions.assignmentId, a.id), eq(submissions.studentId, st.id)));
  const id = newId();
  await db.insert(submissions).values({
    id,
    assignmentId: a.id,
    worksheetId: a.worksheetId,
    studentId: st.id,
    attemptNo: prev.length + 1,
    mode: "teacher",
  });
  const sub = await submitAndGrade(id, responses);
  revalidatePath(`/t/assignments/${a.id}`);
  return { ok: true, message: `${st.name} 학생 답안을 채점했어요: ${sub?.score ?? 0}/${sub?.maxScore ?? 0}점` };
}

/** AI 1차 점수를 그대로 모두 확정 */
export async function confirmAllAiScores(assignmentId: string): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const a = await assignmentFor(ctx, assignmentId);
  if (!a) return { error: "숙제를 찾을 수 없어요." };
  const rows = await db
    .select({ id: answers.id, aiScore: answers.aiScore })
    .from(answers)
    .innerJoin(submissions, eq(submissions.id, answers.submissionId))
    .where(and(eq(submissions.assignmentId, a.id), eq(submissions.status, "submitted"), isNull(answers.isCorrect)));
  let n = 0;
  for (const r of rows) {
    if (r.aiScore == null) continue;
    await confirmAnswer(r.id, r.aiScore, null, ctx.user.id);
    n++;
  }
  await notifyGraded(a.id, a.title);
  revalidatePath(`/t/assignments/${a.id}/grade`);
  return { ok: true, message: n ? `${n}개 답안을 확정했어요.` : "AI 점수가 있는 답안이 없어요." };
}

/** AI 채점이 아직 안 된 답안 다시 채점 */
export async function runAiGrading(assignmentId: string): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const a = await assignmentFor(ctx, assignmentId);
  if (!a) return { error: "숙제를 찾을 수 없어요." };
  const subs = await db
    .select({ id: submissions.id })
    .from(submissions)
    .where(and(eq(submissions.assignmentId, a.id), eq(submissions.status, "submitted")));
  for (const s of subs) await aiGradePending(s.id);
  revalidatePath(`/t/assignments/${a.id}/grade`);
  return { ok: true, message: "AI 채점을 마쳤어요." };
}

async function notifyGraded(assignmentId: string, title: string) {
  const done = await db
    .select({ id: submissions.id, studentId: submissions.studentId, score: submissions.score, maxScore: submissions.maxScore })
    .from(submissions)
    .where(and(eq(submissions.assignmentId, assignmentId), eq(submissions.status, "graded")));
  // 방금 확정된 것만 알리기는 복잡하므로, 확정 직후 graded 가 된 제출에 한 번씩 알림 (중복 방지: 알림 링크 기준)
  const already = await db
    .select({ link: notifications.link })
    .from(notifications)
    .where(and(eq(notifications.type, "graded"), inArray(notifications.link, done.map((d) => `/s/results/${d.id}`).concat(["-"]))));
  const seen = new Set(already.map((x) => x.link));
  for (const d of done) {
    const link = `/s/results/${d.id}`;
    if (seen.has(link)) continue;
    await notify([d.studentId], { type: "graded", title: `채점 완료: ${title}`, body: `${d.score ?? 0}/${d.maxScore ?? 0}점`, link });
  }
}
