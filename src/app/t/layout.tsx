import Link from "next/link";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { answers, assignments, submissions } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { Logo } from "@/components/logo";
import { MobileTopNav, SideNav, SignOutButton, type NavItem } from "@/components/nav";
import { NotificationBell } from "@/components/notification-bell";

export default async function TeacherLayout({ children }: LayoutProps<"/t">) {
  const { user, academy } = await getTeacherContext();
  const [{ pending }] = await db
    .select({ pending: sql<number>`count(*)::int` })
    .from(answers)
    .innerJoin(submissions, eq(submissions.id, answers.submissionId))
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(and(eq(assignments.academyId, academy.id), isNull(answers.isCorrect), eq(submissions.status, "submitted")));

  const items: NavItem[] = [
    { href: "/t", label: "오늘", icon: "🏠", exact: true },
    { href: "/t/classes", label: "반·학생", icon: "👥" },
    { href: "/t/bank", label: "문제은행", icon: "📚" },
    { href: "/t/worksheets", label: "시험지", icon: "📝" },
    { href: "/t/assignments", label: "숙제·채점", icon: "✅", badge: pending || undefined },
    { href: "/t/create", label: "문제 만들기", icon: "✨" },
    { href: "/t/vocab", label: "단어장", icon: "🔤" },
    { href: "/t/reports", label: "리포트", icon: "📊" },
    { href: "/t/settings", label: "학원 설정", icon: "⚙️" },
  ];
  if (user.role === "admin") items.push({ href: "/admin", label: "운영자", icon: "🛠️" });

  return (
    <div className="min-h-screen lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-navy px-3 py-5 lg:flex">
        <div className="mb-6 px-2">
          <Logo href="/t" light />
          <div className="mt-3 truncate text-xs font-medium text-slate-400">{academy.name}</div>
        </div>
        <SideNav
          items={items}
          footer={
            <div className="border-t border-white/10 px-2 pt-4">
              <div className="truncate text-sm font-semibold text-white">{user.name} 선생님</div>
              <div className="mt-1 flex items-center justify-between">
                <Link href="/account" className="text-sm text-slate-400 hover:text-white">
                  내 계정
                </Link>
                <SignOutButton />
              </div>
            </div>
          }
        />
      </aside>
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-navy px-4 lg:bg-white/90 lg:backdrop-blur">
        <div className="flex items-center gap-2 lg:hidden">
          <Logo href="/t" light />
          <MobileTopNav items={items} />
        </div>
        <div className="hidden text-sm font-semibold text-slate-500 lg:block">{academy.name}</div>
        <NotificationBell tone="auto" />
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
