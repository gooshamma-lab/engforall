import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./logo";
import { NotificationBell } from "./notification-bell";

/** 역할과 무관한 공용 페이지(알림, 계정)용 간단한 머리글 */
export function SimpleShell({ children, title, back = { href: "/home", label: "홈으로" } }: { children: ReactNode; title?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
          <Logo href="/home" />
          <span className="flex-1" />
          <NotificationBell />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6 md:py-10">
        <Link href={back.href} className="text-sm font-semibold text-slate-500 hover:text-slate-800">
          ← {back.label}
        </Link>
        {title ? <h1 className="mt-1 mb-6 text-xl font-bold text-slate-900 md:text-2xl">{title}</h1> : null}
        {children}
      </main>
    </div>
  );
}
