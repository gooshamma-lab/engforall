"use client";

import Link from "next/link";
import { buttonClass, cn } from "@/components/ui";

export function PrintToolbar({ title, tabs, back }: { title: string; tabs?: { href: string; label: string; active: boolean }[]; back?: string }) {
  return (
    <div className="no-print sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[210mm] flex-wrap items-center gap-2 px-3 py-2.5">
        {back ? (
          <Link href={back} className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100">
            ←
          </Link>
        ) : null}
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">{title}</span>
        {tabs ? (
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-sm font-semibold">
            {tabs.map((t) => (
              <Link key={t.href} href={t.href} replace className={cn("rounded-md px-3 py-1", t.active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}>
                {t.label}
              </Link>
            ))}
          </div>
        ) : null}
        <button type="button" onClick={() => window.print()} className={buttonClass("primary", "sm")}>
          🖨️ 인쇄 / PDF 저장
        </button>
      </div>
      <p className="mx-auto max-w-[210mm] px-3 pb-2 text-xs text-slate-500">
        화면에서는 읽기 쉽게 한 단으로 보여요. 인쇄·PDF에서는 시험지처럼 2단으로 나뉘어요. PDF로 저장하려면 인쇄 창에서 대상(프린터)을 <b>PDF로 저장</b>으로 고르세요.
      </p>
    </div>
  );
}
