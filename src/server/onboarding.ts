"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { academies, academyMembers, user } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { newCode, newId, newPrefix } from "@/lib/ids";
import { needsGuardianConsent } from "@/lib/consent";
import type { ActionState } from "@/components/forms";

/** 가입 직후(또는 소셜 가입 후 온보딩에서) 역할과 동의 정보를 저장 */
export async function chooseRole(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await getCurrentUser();
  if (!u) return { error: "로그인이 필요해요." };
  if (u.role !== "pending") return { ok: true };
  const role = fd.get("role");
  if (role !== "teacher" && role !== "student") return { error: "역할을 선택해 주세요." };
  if (fd.get("terms") !== "1" || fd.get("privacy") !== "1") return { error: "필수 약관에 동의해 주세요." };

  const birthYear = fd.get("birthYear") ? Number(fd.get("birthYear")) : (u.birthYear ?? null);
  const guardian = fd.get("guardianConsent") === "1" || u.guardianConsent;
  if (role === "student") {
    if (!birthYear) return { error: "출생연도를 선택해 주세요." };
    if (needsGuardianConsent(birthYear) && !guardian) return { error: "만 14세 미만은 법정대리인 동의가 필요해요." };
  }
  await db
    .update(user)
    .set({
      role,
      birthYear,
      guardianConsent: guardian,
      marketingConsent: fd.get("marketing") === "1" || u.marketingConsent,
      updatedAt: new Date(),
    })
    .where(eq(user.id, u.id));
  return { ok: true };
}

export async function chooseRoleAndGo(prev: ActionState, fd: FormData): Promise<ActionState> {
  const r = await chooseRole(prev, fd);
  if (r?.error) return r;
  redirect(fd.get("role") === "teacher" ? "/onboarding" : "/s");
}

async function uniqueValue(gen: () => string, exists: (v: string) => Promise<boolean>) {
  for (let i = 0; i < 20; i++) {
    const v = gen();
    if (!(await exists(v))) return v;
  }
  throw new Error("코드 생성 실패");
}

export async function createAcademyForUser(userId: string, name: string, isSolo: boolean) {
  const joinCode = await uniqueValue(newCode, async (v) => !!(await db.query.academies.findFirst({ where: eq(academies.joinCode, v) })));
  const studentPrefix = await uniqueValue(newPrefix, async (v) => !!(await db.query.academies.findFirst({ where: eq(academies.studentPrefix, v) })));
  const id = newId();
  await db.insert(academies).values({ id, name, joinCode, studentPrefix, isSolo, ownerId: userId });
  await db.insert(academyMembers).values({ id: newId(), academyId: id, userId, role: "owner" });
  return id;
}

export async function createAcademy(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await getCurrentUser();
  if (!u) return { error: "로그인이 필요해요." };
  if (u.role !== "teacher" && u.role !== "admin") return { error: "선생님 계정만 학원을 만들 수 있어요." };
  const existing = await db.query.academyMembers.findFirst({
    where: and(eq(academyMembers.userId, u.id), eq(academyMembers.role, "owner")),
  });
  if (existing) redirect("/t");
  const solo = fd.get("kind") === "solo";
  const name = String(fd.get("name") ?? "").trim() || (solo ? `${u.name} 선생님` : "");
  if (!name) return { error: "학원 이름을 입력해 주세요." };
  if (name.length > 40) return { error: "이름은 40자 이내로 입력해 주세요." };
  await createAcademyForUser(u.id, name, solo);
  redirect("/t?welcome=1");
}

export async function joinAcademy(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await getCurrentUser();
  if (!u) return { error: "로그인이 필요해요." };
  if (u.role !== "teacher") return { error: "선생님 계정만 참여할 수 있어요." };
  const code = String(fd.get("code") ?? "")
    .trim()
    .toUpperCase();
  const ac = await db.query.academies.findFirst({ where: eq(academies.joinCode, code) });
  if (!ac) return { error: "학원 코드를 찾을 수 없어요. 원장님께 코드를 다시 확인해 주세요." };
  const already = await db.query.academyMembers.findFirst({
    where: and(eq(academyMembers.userId, u.id), eq(academyMembers.academyId, ac.id)),
  });
  if (!already) await db.insert(academyMembers).values({ id: newId(), academyId: ac.id, userId: u.id, role: "teacher" });
  redirect("/t?welcome=1");
}
