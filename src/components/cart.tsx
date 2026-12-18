"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Button, buttonClass, Input } from "./ui";
import { createWorksheetFromIds, addQuestionsToWorksheet } from "@/server/worksheet-actions";

const KEY = "enq-cart";
const EVT = "enq-cart-change";

function read(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
let cache: string[] = [];
let cacheRaw = "";
function snapshot() {
  const raw = typeof window === "undefined" ? "[]" : (localStorage.getItem(KEY) ?? "[]");
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cache = read();
  }
  return cache;
}
const empty: string[] = [];
function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}
function write(ids: string[]) {
  localStorage.setItem(KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event(EVT));
}

export function useCart() {
  const ids = useSyncExternalStore(subscribe, snapshot, () => empty);
  return {
    ids,
    has: (id: string) => ids.includes(id),
    toggle: (id: string) => write(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]),
    addMany: (more: string[]) => write([...new Set([...ids, ...more])]),
    clear: () => write([]),
  };
}

export function AddToCartButton({ id, groupIds }: { id: string; groupIds?: string[] }) {
  const cart = useCart();
  const inCart = cart.has(id);
  return (
    <button
      type="button"
      onClick={() => (groupIds && !inCart ? cart.addMany(groupIds) : cart.toggle(id))}
      className={buttonClass(inCart ? "soft" : "outline", "sm")}
    >
      {inCart ? "✓ 담음" : "+ 담기"}
    </button>
  );
}

export function AddAllButton({ ids }: { ids: string[] }) {
  const cart = useCart();
  return (
    <Button type="button" size="sm" variant="ghost" onClick={() => cart.addMany(ids)}>
      이 페이지 모두 담기
    </Button>
  );
}

const noopSubscribe = () => () => {};

export function CartBar({ worksheetId }: { worksheetId?: string }) {
  const cart = useCart();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!mounted || !cart.ids.length) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(15,29,64,0.08)] backdrop-blur lg:left-60">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
        <div className="mr-2 text-sm font-semibold text-slate-800">
          🧺 <b className="text-brand-700">{cart.ids.length}</b>문항 담음
        </div>
        <button className="text-sm text-slate-500 underline" onClick={() => cart.clear()}>
          비우기
        </button>
        <div className="ml-auto flex flex-1 flex-wrap items-center justify-end gap-2">
          {err ? <span className="text-sm text-red-600">{err}</span> : null}
          {worksheetId ? (
            <Button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const r = await addQuestionsToWorksheet(worksheetId, cart.ids);
                setBusy(false);
                if (r?.error) return setErr(r.error);
                cart.clear();
                router.push(`/t/worksheets/${worksheetId}`);
              }}
            >
              시험지에 추가
            </Button>
          ) : (
            <>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="시험지 제목" className="h-9 max-w-[220px]" />
              <Button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const r = await createWorksheetFromIds(title || "새 시험지", cart.ids);
                  setBusy(false);
                  if (r?.error) return setErr(r.error);
                  cart.clear();
                  router.push(`/t/worksheets/${(r?.data as { id: string }).id}?created=1`);
                }}
              >
                시험지 만들기 →
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
