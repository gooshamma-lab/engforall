import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { auth } from "./auth";
import { db } from "@/db";
import { academies, academyMembers, classStudents, classes, user } from "@/db/schema";

export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

/** DB의 최신 사용자 정보 (역할·포인트 등) */
export const getCurrentUser = cache(async () => {
  const s = await getSession();
  if (!s) return null;
  const row = await db.query.user.findFirst({ where: eq(user.id, s.user.id) });
  if (!row || row.disabled) return null;
  return row;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  return u;
}

export function homePathFor(role: string) {
  if (role === "admin") return "/admin";
  if (role === "teacher") return "/t";
  if (role === "student") return "/s";
  return "/onboarding";
}

export async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== "admin") redirect(homePathFor(u.role));
  return u;
}

/** 선생님 + 소속 학원 */
export const getTeacherContext = cache(async () => {
  const u = await requireUser();
  if (u.role !== "teacher" && u.role !== "admin") redirect(homePathFor(u.role));
  const m = await db
    .select({ academy: academies, role: academyMembers.role })
    .from(academyMembers)
    .innerJoin(academies, eq(academies.id, academyMembers.academyId))
    .where(and(eq(academyMembers.userId, u.id), inArray(academyMembers.role, ["owner", "teacher"])))
    .limit(1);
  if (!m[0]) redirect("/onboarding");
  if (m[0].academy.status === "suspended") redirect("/suspended");
  return { user: u, academy: m[0].academy, memberRole: m[0].role as "owner" | "teacher" };
});

export type TeacherContext = Awaited<ReturnType<typeof getTeacherContext>>;

/** 학생 + 소속 학원·반 (개인 학생은 academy가 없을 수 있음) */
export const getStudentContext = cache(async () => {
  const u = await requireUser();
  if (u.role !== "student") redirect(homePathFor(u.role));
  const mem = await db
    .select({ academy: academies })
    .from(academyMembers)
    .innerJoin(academies, eq(academies.id, academyMembers.academyId))
    .where(and(eq(academyMembers.userId, u.id), eq(academyMembers.role, "student")));
  const myClasses = await db
    .select({ id: classes.id, name: classes.name, academyId: classes.academyId })
    .from(classStudents)
    .innerJoin(classes, eq(classes.id, classStudents.classId))
    .where(eq(classStudents.studentId, u.id));
  const academy = mem[0]?.academy ?? null;
  return {
    user: u,
    academy,
    academies: mem.map((x) => x.academy),
    classes: myClasses,
    selfStudyAllowed: academy ? academy.allowSelfStudy : true,
  };
});

export type StudentContext = Awaited<ReturnType<typeof getStudentContext>>;
