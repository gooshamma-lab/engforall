"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { academies, account, notifications, pushSubscriptions, session, user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { requireUser } from "@/lib/session";
import { newId } from "@/lib/ids";
import type { ActionState } from "@/components/forms";
import { notify } from "./notify";

export async function updateMyName(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  const name = String(fd.get("name") ?? "").trim().slice(0, 30);
  if (!name) return { error: "이름을 입력해 주세요." };
  if (u.managed) return { error: "학원에서 만든 계정은 선생님이 이름을 바꿀 수 있어요." };
  await db.update(user).set({ name, updatedAt: new Date() }).where(eq(user.id, u.id));
  revalidatePath("/", "layout");
  return { ok: true, message: "저장했어요." };
}

export async function updateMarketing(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  await db.update(user).set({ marketingConsent: fd.get("marketing") === "on" }).where(eq(user.id, u.id));
  return { ok: true, message: "저장했어요." };
}

export async function markAllRead() {
  const u = await requireUser();
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, u.id), isNull(notifications.readAt)));
  revalidatePath("/", "layout");
}

type SubJson = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

export async function savePushSubscription(sub: SubJson) {
  const u = await requireUser();
  const endpoint = String(sub?.endpoint ?? "");
  const p256dh = String(sub?.keys?.p256dh ?? "");
  const authKey = String(sub?.keys?.auth ?? "");
  if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !p256dh || !authKey || p256dh.length > 200 || authKey.length > 100) {
    return { ok: false };
  }
  await db
    .insert(pushSubscriptions)
    .values({ id: newId(), userId: u.id, endpoint, p256dh, auth: authKey })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId: u.id, p256dh, auth: authKey } });
  return { ok: true };
}

export async function removePushSubscription(endpoint: string) {
  const u = await requireUser();
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.userId, u.id), eq(pushSubscriptions.endpoint, String(endpoint))));
  return { ok: true };
}

export async function sendTestPush() {
  const u = await requireUser();
  await notify([u.id], { type: "test", title: "알림 테스트", body: "휴대폰 알림이 잘 오고 있어요 👍", link: "/notifications" });
  return { ok: true };
}

/**
 * 회원 탈퇴: 학습 기록은 학원 통계를 위해 남기되, 개인을 알아볼 수 있는 정보는 지우고 로그인을 막는다.
 */
export async function deleteMyAccount(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  if (String(fd.get("confirm") ?? "").trim() !== "탈퇴") return { error: "확인을 위해 '탈퇴'라고 입력해 주세요." };
  if (u.managed) return { error: "학원에서 만든 계정은 선생님께 삭제를 요청해 주세요." };
  if (u.role === "admin") return { error: "운영자 계정은 여기서 탈퇴할 수 없어요." };
  const owned = await db.query.academies.findFirst({ where: and(eq(academies.ownerId, u.id), eq(academies.status, "active")) });
  if (owned && !owned.isSolo) return { error: `'${owned.name}' 원장 계정이에요. 다른 선생님에게 원장을 넘기거나 고객센터로 문의해 주세요.` };
  if (owned?.isSolo) await db.update(academies).set({ status: "suspended", name: "탈퇴한 학원" }).where(eq(academies.id, owned.id));

  await db
    .update(user)
    .set({
      name: "탈퇴한 사용자",
      email: `deleted-${u.id}@deleted.invalid`,
      username: null,
      displayUsername: null,
      image: null,
      birthYear: null,
      marketingConsent: false,
      disabled: true,
      updatedAt: new Date(),
    })
    .where(eq(user.id, u.id));
  await db.delete(account).where(eq(account.userId, u.id));
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.userId, u.id));
  await db.delete(session).where(eq(session.userId, u.id));
  await auth.api.signOut({ headers: await headers() }).catch(() => null);
  redirect("/?bye=1");
}
