import "server-only";
import * as webpush from "web-push";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { notifications, pushSubscriptions, user } from "@/db/schema";
import { newId } from "@/lib/ids";
import { sendEmail } from "@/lib/email";
import { APP } from "@/lib/config";

export type NotifyInput = {
  type: string;
  title: string;
  body?: string;
  link?: string;
  /** 이메일도 보낼지 (실제 이메일 주소가 있는 사용자만) */
  email?: boolean;
};

let vapidReady: boolean | null = null;
function ensureVapid() {
  if (vapidReady !== null) return vapidReady;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (vapidReady = false);
  webpush.setVapidDetails(`mailto:${process.env.VAPID_SUBJECT_EMAIL ?? APP.supportEmail}`, pub, priv);
  return (vapidReady = true);
}

/** 앱 내 알림 + 휴대폰 푸시(설정된 경우) + 이메일(선택) */
export async function notify(userIds: string[], n: NotifyInput) {
  const ids = [...new Set(userIds)].filter(Boolean);
  if (!ids.length) return;
  await db.insert(notifications).values(
    ids.map((userId) => ({ id: newId(), userId, type: n.type, title: n.title, body: n.body ?? null, link: n.link ?? null })),
  );

  const jobs: Promise<unknown>[] = [];
  if (ensureVapid()) {
    const subs = await db.select().from(pushSubscriptions).where(inArray(pushSubscriptions.userId, ids));
    const payload = JSON.stringify({ title: n.title, body: n.body ?? "", link: n.link ?? "/notifications"});
    for (const s of subs) {
      jobs.push(
        webpush
          .sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24 })
          .catch(async (e: { statusCode?: number }) => {
            // 만료된 구독 정리
            if (e?.statusCode === 404 || e?.statusCode === 410) await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, s.id));
          }),
      );
    }
  }
  if (n.email) {
    const rows = await db.select({ email: user.email, name: user.name }).from(user).where(inArray(user.id, ids));
    const url = n.link ? new URL(n.link, APP.url).toString() : APP.url;
    for (const r of rows) {
      jobs.push(
        sendEmail({
          to: r.email,
          subject: `[${APP.name}] ${n.title}`,
          html: `<p>${escapeHtml(r.name)}님,</p><p><b>${escapeHtml(n.title)}</b></p>${n.body ? `<p>${escapeHtml(n.body)}</p>` : ""}<p><a href="${url}">${APP.name}에서 확인하기</a></p>`,
        }).catch(() => undefined),
      );
    }
  }
  await Promise.allSettled(jobs);
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
