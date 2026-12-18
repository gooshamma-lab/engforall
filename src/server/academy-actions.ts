"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { academies, academyMembers } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { newCode } from "@/lib/ids";
import type { ActionState } from "@/components/forms";

const MAX_LOGO = 300 * 1024;

async function requireOwner() {
  const ctx = await getTeacherContext();
  if (ctx.memberRole !== "owner" && ctx.user.role !== "admin") throw new Error("원장(학원 만든 사람)만 바꿀 수 있어요.");
  return ctx;
}

export async function updateAcademy(_: ActionState, fd: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await requireOwner();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return { error: "학원 이름을 입력해 주세요." };
  const patch: Partial<typeof academies.$inferInsert> = {
    name: name.slice(0, 40),
    allowSelfStudy: fd.get("allowSelfStudy") === "on",
  };
  const logo = fd.get("logo");
  if (logo instanceof File && logo.size > 0) {
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(logo.type)) return { error: "로고는 PNG, JPG, WEBP, SVG 파일만 올릴 수 있어요." };
    if (logo.size > MAX_LOGO) return { error: "로고 파일은 300KB 이하로 올려 주세요." };
    const buf = Buffer.from(await logo.arrayBuffer());
    patch.logoUrl = `data:${logo.type};base64,${buf.toString("base64")}`;
  }
  if (fd.get("removeLogo") === "on") patch.logoUrl = null;
  await db.update(academies).set(patch).where(eq(academies.id, ctx.academy.id));
  revalidatePath("/t", "layout");
  return { ok: true, message: "저장했어요." };
}

export async function regenerateTeacherCode() {
  const ctx = await requireOwner();
  for (let i = 0; i < 10; i++) {
    const code = newCode();
    const hit = await db.query.academies.findFirst({ where: eq(academies.joinCode, code), columns: { id: true } });
    if (hit) continue;
    await db.update(academies).set({ joinCode: code }).where(eq(academies.id, ctx.academy.id));
    break;
  }
  revalidatePath("/t/settings");
}

export async function removeTeacher(userId: string) {
  const ctx = await requireOwner();
  if (userId === ctx.academy.ownerId) return;
  await db
    .delete(academyMembers)
    .where(and(eq(academyMembers.academyId, ctx.academy.id), eq(academyMembers.userId, userId), eq(academyMembers.role, "teacher")));
  revalidatePath("/t/settings");
}
