"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { academyMembers, classStudents, classTeachers, classes, user } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { newCode, newId } from "@/lib/ids";
import { classFor, studentFor } from "./access";
import { createManagedStudents, parseStudentLines, resetStudentPassword } from "./students";
import type { ActionState } from "@/components/forms";

async function uniqueClassCode() {
  for (let i = 0; i < 10; i++) {
    const code = newCode();
    const hit = await db.query.classes.findFirst({ where: eq(classes.joinCode, code), columns: { id: true } });
    if (!hit) return code;
  }
  return newCode() + newCode();
}

export async function regenerateClassCode(classId: string) {
  const ctx = await getTeacherContext();
  const c = await classFor(ctx, classId);
  if (!c) return;
  await db.update(classes).set({ joinCode: await uniqueClassCode() }).where(eq(classes.id, c.id));
  revalidatePath(`/t/classes/${c.id}`);
}

export async function createClass(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return { error: "반 이름을 입력해 주세요." };
  const id = newId();
  await db.insert(classes).values({
    id,
    academyId: ctx.academy.id,
    name: name.slice(0, 40),
    grade: String(fd.get("grade") ?? "") || null,
    joinCode: await uniqueClassCode(),
    createdBy: ctx.user.id,
  });
  await db.insert(classTeachers).values({ classId: id, userId: ctx.user.id });
  redirect(`/t/classes/${id}?new=1`);
}

export async function updateClass(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const c = await classFor(ctx, String(fd.get("id")));
  if (!c) return { error: "반을 찾을 수 없어요." };
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return { error: "반 이름을 입력해 주세요." };
  await db
    .update(classes)
    .set({ name: name.slice(0, 40), grade: String(fd.get("grade") ?? "") || null })
    .where(eq(classes.id, c.id));
  revalidatePath(`/t/classes/${c.id}`);
  return { ok: true, message: "저장했어요." };
}

export async function archiveClass(classId: string) {
  const ctx = await getTeacherContext();
  const c = await classFor(ctx, classId);
  if (!c) return;
  await db.update(classes).set({ archived: !c.archived }).where(eq(classes.id, c.id));
  redirect("/t/classes");
}

export async function addStudentsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const c = await classFor(ctx, String(fd.get("classId")));
  if (!c) return { error: "반을 찾을 수 없어요." };
  const lines = parseStudentLines(String(fd.get("lines") ?? ""));
  if (!lines.length) return { error: "학생 이름을 한 줄에 한 명씩 입력해 주세요." };
  const { created, errors } = await createManagedStudents({
    academyId: ctx.academy.id,
    prefix: ctx.academy.studentPrefix,
    classId: c.id,
    students: lines,
  });
  revalidatePath(`/t/classes/${c.id}`);
  return {
    ok: created.length > 0,
    error: errors.length ? errors.join("\n") : undefined,
    message: created.length ? `${created.length}명의 계정을 만들었어요. 아래 아이디와 비밀번호를 학생들에게 전달하세요.` : undefined,
    data: created,
  };
}

/** 이미 학원에 있는 학생을 이 반에 추가 */
export async function addExistingStudent(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const c = await classFor(ctx, String(fd.get("classId")));
  if (!c) return { error: "반을 찾을 수 없어요." };
  const s = await studentFor(ctx, String(fd.get("studentId")));
  if (!s) return { error: "학생을 찾을 수 없어요." };
  await db.insert(classStudents).values({ classId: c.id, studentId: s.id }).onConflictDoNothing();
  revalidatePath(`/t/classes/${c.id}`);
  return { ok: true, message: `${s.name} 학생을 추가했어요.` };
}

export async function removeFromClass(classId: string, studentId: string) {
  const ctx = await getTeacherContext();
  const c = await classFor(ctx, classId);
  if (!c) return;
  await db.delete(classStudents).where(and(eq(classStudents.classId, c.id), eq(classStudents.studentId, studentId)));
  revalidatePath(`/t/classes/${c.id}`);
}

export async function resetPasswordAction(studentId: string): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const s = await studentFor(ctx, studentId);
  if (!s) return { error: "학생을 찾을 수 없어요." };
  if (!s.managed) return { error: "직접 가입한 학생은 본인이 [비밀번호 찾기]로 바꿔야 해요." };
  const password = await resetStudentPassword(s.id);
  return { ok: true, message: `새 비밀번호: ${password}`, data: { username: s.username, password } };
}

export async function setStudentDisabled(studentId: string, disabled: boolean) {
  const ctx = await getTeacherContext();
  const s = await studentFor(ctx, studentId);
  if (!s || !s.managed) return;
  await db.update(user).set({ disabled }).where(eq(user.id, s.id));
  revalidatePath(`/t/students/${s.id}`);
}

export async function renameStudent(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const s = await studentFor(ctx, String(fd.get("studentId")));
  if (!s) return { error: "학생을 찾을 수 없어요." };
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return { error: "이름을 입력해 주세요." };
  await db.update(user).set({ name: name.slice(0, 30) }).where(eq(user.id, s.id));
  revalidatePath(`/t/students/${s.id}`);
  return { ok: true, message: "저장했어요." };
}

/** 학원에서 학생 내보내기 (계정은 유지, 선생님이 만든 계정은 비활성화) */
export async function removeStudentFromAcademy(studentId: string) {
  const ctx = await getTeacherContext();
  const s = await studentFor(ctx, studentId);
  if (!s) return;
  const cls = await db.select({ id: classes.id }).from(classes).where(eq(classes.academyId, ctx.academy.id));
  for (const c of cls) await db.delete(classStudents).where(and(eq(classStudents.classId, c.id), eq(classStudents.studentId, s.id)));
  await db.delete(academyMembers).where(and(eq(academyMembers.academyId, ctx.academy.id), eq(academyMembers.userId, s.id)));
  if (s.managed) await db.update(user).set({ disabled: true }).where(eq(user.id, s.id));
  redirect("/t/classes");
}
