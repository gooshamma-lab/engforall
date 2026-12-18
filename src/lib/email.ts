import "server-only";
import { APP } from "./config";

/**
 * 이메일 발송. RESEND_API_KEY가 있으면 Resend(무료 월 3,000통)로 보내고,
 * 없으면 서버 로그에만 남긴다.
 */
export async function sendEmail(opts: { to: string; subject: string; html: string }) {
  if (opts.to.endsWith(".invalid")) return { skipped: true };
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email:not-configured] to=${opts.to} subject=${opts.subject}`);
    // 개발 중에는 링크를 확인할 수 있도록 본문의 링크를 로그에 남긴다
    if (process.env.NODE_ENV !== "production") console.info(`[email:dev] links=${[...opts.html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).join(" ")}`);
    return { skipped: true };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? `${APP.name} <onboarding@resend.dev>`,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
    }),
  });
  if (!res.ok) console.error("[email] send failed", res.status, await res.text().catch(() => ""));
  return { skipped: false, ok: res.ok };
}
