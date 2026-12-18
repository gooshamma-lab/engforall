import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { questionReports, questions } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { Logo } from "@/components/logo";
import { MobileTopNav, SideNav, SignOutButton, type NavItem } from "@/components/nav";
import { NotificationBell } from "@/components/notification-bell";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const u = await requireAdmin();
  const [[{ pending }], [{ reports }]] = await Promise.all([
    db.select({ pending: sql<number>`count(*)::int` }).from(questions).where(sql`${questions.scope} = 'public' and ${questions.status} in ('pending','draft')`),
    db.select({ reports: sql<number>`count(*)::int` }).from(questionReports).where(eq(questionReports.status, "open")),
  ]);
  const items: NavItem[] = [
    { href: "/admin", label: "대시보드", icon: "📈", exact: true },
    { href: "/admin/review", label: "검수·신고", icon: "🔎", badge: pending + reports || undefined },
    { href: "/admin/generate", label: "AI 대량 생성", icon: "✨" },
    { href: "/admin/content", label: "교과서·단원", icon: "📘" },
    { href: "/admin/users", label: "회원", icon: "👤" },
    { href: "/admin/academies", label: "학원", icon: "🏫" },
    { href: "/t", label: "선생님 화면", icon: "↩️" },
  ];
  return (
    <div className="min-h-screen lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-navy px-3 py-5 lg:flex">
        <div className="mb-6 px-2">
          <Logo href="/admin" light />
          <div className="mt-3 text-xs font-semibold text-amber-300">운영자 모드</div>
        </div>
        <SideNav
          items={items}
          footer={
            <div className="border-t border-white/10 px-2 pt-4">
              <div className="truncate text-sm font-semibold text-white">{u.name}</div>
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
          <Logo href="/admin" light />
          <MobileTopNav items={items} />
        </div>
        <div className="hidden text-sm font-semibold text-amber-700 lg:block">운영자</div>
        <NotificationBell tone="auto" />
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
