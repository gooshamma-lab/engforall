import Link from "next/link";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { cn } from "./ui";

export async function NotificationBell({ tone = "light" }: { tone?: "light" | "auto" }) {
  const u = await getCurrentUser();
  if (!u) return null;
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, u.id), isNull(notifications.readAt)));
  return (
    <Link
      href="/notifications"
      aria-label={`알림 ${n}개`}
      className={cn(
        "relative flex h-9 w-9 items-center justify-center rounded-full text-lg",
        tone === "auto" ? "text-white hover:bg-white/10 lg:text-slate-600 lg:hover:bg-slate-100" : "text-slate-600 hover:bg-slate-100",
      )}
    >
      🔔
      {n > 0 ? (
        <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-red-500 px-1 text-center text-[11px] font-bold leading-[18px] text-white">
          {n > 99 ? "99+" : n}
        </span>
      ) : null}
    </Link>
  );
}
