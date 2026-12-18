import Link from "next/link";
import { getStudentContext } from "@/lib/session";
import { Logo } from "@/components/logo";
import { BottomTabs, SignOutButton, TopTabs, type NavItem } from "@/components/nav";
import { NotificationBell } from "@/components/notification-bell";

export default async function StudentLayout({ children }: LayoutProps<"/s">) {
  const ctx = await getStudentContext();
  const items: NavItem[] = [
    { href: "/s", label: "홈", icon: "🏠", exact: true },
    { href: "/s/assignments", label: "숙제", icon: "📚" },
    ...(ctx.selfStudyAllowed ? [{ href: "/s/practice", label: "자습", icon: "✏️" }] : []),
    { href: "/s/wrong", label: "오답노트", icon: "📕" },
    { href: "/s/stats", label: "내 기록", icon: "📈" },
  ];
  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4">
          <Logo href="/s" />
          <div className="hidden flex-1 md:block">
            <TopTabs items={items} />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 sm:flex" title="연속 학습일">
              🔥 {ctx.user.streak}일
            </span>
            <span className="hidden rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 sm:block" title="포인트">
              {ctx.user.points.toLocaleString()}P
            </span>
            <NotificationBell />
            <details className="relative">
              <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                {ctx.user.name.slice(0, 1)}
              </summary>
              <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-2 text-sm shadow-lg">
                <div className="px-2 py-1.5">
                  <div className="font-semibold text-slate-900">{ctx.user.name}</div>
                  <div className="truncate text-xs text-slate-500">{ctx.user.username ?? ctx.user.email}</div>
                </div>
                <Link href="/account" className="block rounded-lg px-2 py-1.5 hover:bg-slate-50">
                  내 계정
                </Link>
                <SignOutButton className="block w-full rounded-lg px-2 py-1.5 text-left text-slate-600 hover:bg-slate-50" />
              </div>
            </details>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-5 md:py-8">{children}</main>
      <BottomTabs items={items} />
    </div>
  );
}
