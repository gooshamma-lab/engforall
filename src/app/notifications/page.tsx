import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { fmtRelative } from "@/lib/dates";
import { SimpleShell } from "@/components/simple-shell";
import { Card, EmptyState, cn } from "@/components/ui";
import { PushToggle } from "@/components/push-toggle";

export const metadata: Metadata = { title: "알림" };

const ICON: Record<string, string> = {
  assignment: "📚",
  reminder: "⏰",
  submitted: "📥",
  graded: "✅",
  essay: "✍️",
  report: "📊",
  review: "🔎",
  clinic: "🩺",
  test: "🔔",
};

export default async function NotificationsPage() {
  const u = await requireUser();
  const rows = await db.select().from(notifications).where(eq(notifications.userId, u.id)).orderBy(desc(notifications.createdAt)).limit(60);
  // 화면에 보여 준 뒤 모두 읽음 처리
  after(async () => {
    await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, u.id), isNull(notifications.readAt)));
  });
  return (
    <SimpleShell title="알림">
      <div className="mb-4">
        <PushToggle compact />
      </div>
      <Card>
        {rows.length === 0 ? (
          <EmptyState icon="🔔" title="아직 알림이 없어요" desc="숙제가 나오거나 채점이 끝나면 여기에 알려 드려요." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((n) => {
              const inner = (
                <div className={cn("flex gap-3 px-5 py-4", !n.readAt && "bg-brand-50/60")}>
                  <span className="text-xl" aria-hidden>
                    {ICON[n.type] ?? "🔔"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <p className={cn("flex-1 text-[15px] text-slate-900", !n.readAt && "font-semibold")}>{n.title}</p>
                      <span className="shrink-0 text-xs text-slate-400">{fmtRelative(n.createdAt)}</span>
                    </div>
                    {n.body ? <p className="mt-0.5 text-sm text-slate-600">{n.body}</p> : null}
                  </div>
                </div>
              );
              return <li key={n.id}>{n.link ? <Link href={n.link} className="block hover:bg-slate-50">{inner}</Link> : inner}</li>;
            })}
          </ul>
        )}
      </Card>
    </SimpleShell>
  );
}
