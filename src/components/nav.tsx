"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cn } from "./ui";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

export type NavItem = { href: string; label: string; icon: ReactNode; exact?: boolean; badge?: number };

function isActive(path: string, item: NavItem) {
  return item.exact ? path === item.href : path === item.href || path.startsWith(item.href + "/");
}

export function SideNav({ items, footer }: { items: NavItem[]; footer?: ReactNode }) {
  const path = usePathname();
  return (
    <nav className="flex flex-1 flex-col gap-0.5">
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-[14.5px] font-semibold transition-colors",
            isActive(path, it) ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white",
          )}
        >
          <span className="w-5 text-center text-base">{it.icon}</span>
          <span className="flex-1">{it.label}</span>
          {it.badge ? <span className="rounded-full bg-brand-500 px-1.5 text-[11px] font-bold text-white">{it.badge}</span> : null}
        </Link>
      ))}
      {footer ? <div className="mt-auto pt-4">{footer}</div> : null}
    </nav>
  );
}

export function MobileTopNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const current = items.find((it) => isActive(path, it));
  return (
    <div className="lg:hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-white hover:bg-white/10"
        aria-expanded={open}
      >
        <span>{current?.icon}</span>
        {current?.label ?? "메뉴"}
        <span className="text-xs">▾</span>
      </button>
      {open ? (
        <div className="absolute left-0 right-0 top-14 z-40 border-b border-slate-200 bg-white p-2 shadow-lg" onClick={() => setOpen(false)}>
          <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
            {items.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold",
                  isActive(path, it) ? "bg-brand-50 text-brand-700" : "text-slate-700",
                )}
              >
                <span>{it.icon}</span>
                {it.label}
                {it.badge ? <span className="ml-auto rounded-full bg-brand-500 px-1.5 text-[11px] text-white">{it.badge}</span> : null}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function BottomTabs({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
      <div className="mx-auto grid max-w-lg" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            className={cn(
              "relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold",
              isActive(path, it) ? "text-brand-700" : "text-slate-500",
            )}
          >
            <span className="text-lg leading-none">{it.icon}</span>
            {it.label}
            {it.badge ? <span className="absolute right-[28%] top-1 h-2 w-2 rounded-full bg-red-500" /> : null}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function TopTabs({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          className={cn(
            "relative rounded-lg px-3 py-2 text-sm font-semibold",
            isActive(path, it) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100",
          )}
        >
          {it.label}
          {it.badge ? <span className="absolute right-1 top-1.5 h-1.5 w-1.5 rounded-full bg-red-500" /> : null}
        </Link>
      ))}
    </nav>
  );
}

export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      className={className ?? "text-sm text-slate-400 hover:text-white"}
      onClick={async () => {
        await authClient.signOut();
        router.replace("/");
        router.refresh();
      }}
    >
      로그아웃
    </button>
  );
}
