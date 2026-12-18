"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { classStudents, reports } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { addDays, kstDate } from "@/lib/dates";
import type { ActionState } from "@/components/forms";
import { classFor, studentFor } from "./access";
import { createReportRecord, monthRange } from "./reports";

function periodFrom(fd: FormData) {
  const p = String(fd.get("period") ?? "30d");
  const today = kstDate();
  if (p === "thisMonth" || p === "lastMonth") {
    const [y, m] = today.split("-").map(Number);
    const r = p === "thisMonth" ? monthRange(y, m) : m === 1 ? monthRange(y - 1, 12) : monthRange(y, m - 1);
    return { start: r.start, end: p === "thisMonth" ? today : r.end, label: r.label };
  }
  if (p === "custom") {
    const start = String(fd.get("start") ?? "");
    const end = String(fd.get("end") ?? "");
    if (/^\d{4}-\d{2}-\d{2}$/.test(start) && /^\d{4}-\d{2}-\d{2}$/.test(end) && start <= end) return { start, end, label: `${start} ~ ${end}` };
  }
  const start = addDays(today, -29);
  return { start, end: today, label: `${start} ~ ${today} (최근 30일)` };
}

export async function createReportAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const st = await studentFor(ctx, String(fd.get("studentId")));
  if (!st) return { error: "학생을 찾을 수 없어요." };
  const { start, end, label } = periodFrom(fd);
  const id = await createReportRecord({
    studentId: st.id,
    academy: ctx.academy,
    start,
    end,
    label,
    createdBy: ctx.user.id,
    comment: String(fd.get("comment") ?? "").trim() || null,
  });
  redirect(`/t/reports/${id}?created=1`);
}

export async function createClassReports(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const c = await classFor(ctx, String(fd.get("classId")));
  if (!c) return { error: "반을 골라 주세요." };
  const { start, end, label } = periodFrom(fd);
  const members = await db.select({ id: classStudents.studentId }).from(classStudents).where(eq(classStudents.classId, c.id));
  for (const m of members) await createReportRecord({ studentId: m.id, academy: ctx.academy, start, end, label, createdBy: ctx.user.id });
  revalidatePath("/t/reports");
  return { ok: true, message: `${c.name} 학생 ${members.length}명의 리포트를 만들었어요. 각 리포트에서 선생님 한마디를 적고 링크를 보내 주세요.` };
}

export async function updateReportComment(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const r = await db.query.reports.findFirst({ where: and(eq(reports.id, String(fd.get("id"))), eq(reports.academyId, ctx.academy.id)) });
  if (!r) return { error: "리포트를 찾을 수 없어요." };
  await db.update(reports).set({ teacherComment: String(fd.get("comment") ?? "").trim() || null }).where(eq(reports.id, r.id));
  revalidatePath(`/t/reports/${r.id}`);
  return { ok: true, message: "저장했어요. 학부모 링크에도 바로 반영돼요." };
}

export async function deleteReport(id: string) {
  const ctx = await getTeacherContext();
  await db.delete(reports).where(and(eq(reports.id, id), eq(reports.academyId, ctx.academy.id)));
  redirect("/t/reports");
}
