"use client";

import { useState, useTransition } from "react";
import { moveItem, removeItem, setItemPoints, swapItem } from "@/server/worksheet-actions";
import { Spinner } from "@/components/forms";

export function ItemActions({ itemId, points, first, last }: { itemId: string; points: number; first: boolean; last: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const btn = "h-7 rounded-md px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-30";
  return (
    <div className="flex items-center gap-0.5">
      {pending ? <Spinner className="mr-1 h-3.5 w-3.5 text-slate-400" /> : null}
      {msg ? <span className="mr-1 max-w-[160px] truncate text-xs text-red-600" title={msg}>{msg}</span> : null}
      <label className="mr-1 flex items-center gap-1 text-xs text-slate-500">
        <input
          type="number"
          defaultValue={points}
          min={0}
          max={100}
          className="h-7 w-12 rounded border border-slate-200 px-1 text-center text-xs"
          onBlur={(e) => {
            const v = Number(e.target.value);
            if (v !== points) start(() => setItemPoints(itemId, v));
          }}
        />
        점
      </label>
      <button className={btn} disabled={first || pending} onClick={() => start(() => moveItem(itemId, -1))} aria-label="위로">
        ↑
      </button>
      <button className={btn} disabled={last || pending} onClick={() => start(() => moveItem(itemId, 1))} aria-label="아래로">
        ↓
      </button>
      <button
        className={btn}
        disabled={pending}
        onClick={() =>
          start(async () => {
            setMsg(null);
            const r = await swapItem(itemId);
            if (r?.error) setMsg(r.error);
          })
        }
      >
        🔄 교체
      </button>
      <button
        className={`${btn} text-red-600`}
        disabled={pending}
        onClick={() => {
          if (confirm("이 문제를 시험지에서 뺄까요?")) start(() => removeItem(itemId));
        }}
      >
        삭제
      </button>
    </div>
  );
}

export function SheetButton({ action, children, confirmText, className }: { action: () => Promise<unknown>; children: React.ReactNode; confirmText?: string; className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      className={className}
      disabled={pending}
      onClick={() => {
        if (confirmText && !confirm(confirmText)) return;
        start(async () => {
          await action();
        });
      }}
    >
      {pending ? "…" : children}
    </button>
  );
}
