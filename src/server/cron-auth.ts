import "server-only";
import { timingSafeEqual } from "node:crypto";

/** Vercel Schedules(path target)가 보내는 Authorization: Bearer CRON_SECRET 확인 */
export function cronAuthorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}
