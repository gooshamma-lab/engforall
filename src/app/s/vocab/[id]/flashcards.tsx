"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/components/ui";

type W = { id: string; word: string; meaning: string; example: string | null };

/** 단어 카드: 눌러서 뒤집기, ← → 이동, '외웠어요'는 이 기기에 저장 */
export function Flashcards({ listId, words }: { listId: string; words: W[] }) {
  const key = `enq:vocab:${listId}`;
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [hideKnown, setHideKnown] = useState(true);
  const [order, setOrder] = useState<string[]>(() => words.map((w) => w.id));
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [front, setFront] = useState<"word" | "meaning">("word");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage는 마운트 후에만 읽을 수 있음
      if (raw) setKnown(new Set(JSON.parse(raw) as string[]));
    } catch {}
  }, [key]);

  const byId = useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);
  const deck = order.filter((id) => !hideKnown || !known.has(id)).map((id) => byId.get(id)!).filter(Boolean);
  const idx = Math.min(i, Math.max(0, deck.length - 1));
  const cur = deck[idx];

  function save(next: Set<string>) {
    setKnown(next);
    try {
      localStorage.setItem(key, JSON.stringify([...next]));
    } catch {}
  }
  function go(d: number) {
    setFlipped(false);
    setI(Math.max(0, Math.min(deck.length - 1, idx + d)));
  }
  function markKnown() {
    if (!cur) return;
    const next = new Set(known);
    if (next.has(cur.id)) next.delete(cur.id);
    else next.add(cur.id);
    save(next);
    setFlipped(false);
    if (!hideKnown) go(1);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const knownCount = words.filter((w) => known.has(w.id)).length;
  const showFront = front === "word" ? !flipped : flipped;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-slate-700">
          외운 단어 {knownCount} / {words.length}
        </span>
        <span className="flex-1" />
        <label className="flex cursor-pointer items-center gap-1.5 text-slate-600">
          <input type="checkbox" checked={hideKnown} onChange={(e) => { setHideKnown(e.target.checked); setI(0); setFlipped(false); }} className="accent-brand-600" />
          외운 단어 숨기기
        </label>
        <button type="button" onClick={() => setFront(front === "word" ? "meaning" : "word")} className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50">
          {front === "word" ? "뜻 먼저 보기" : "단어 먼저 보기"}
        </button>
        <button
          type="button"
          onClick={() => {
            const a = [...order];
            for (let k = a.length - 1; k > 0; k--) {
              const j = Math.floor(Math.random() * (k + 1));
              [a[k], a[j]] = [a[j], a[k]];
            }
            setOrder(a);
            setI(0);
            setFlipped(false);
          }}
          className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50"
        >
          섞기
        </button>
      </div>

      {cur ? (
        <>
          <button
            type="button"
            onClick={() => setFlipped(!flipped)}
            className={cn(
              "flex h-56 w-full flex-col items-center justify-center rounded-2xl border px-6 text-center shadow-sm transition-colors md:h-64",
              showFront ? "border-slate-200 bg-white" : "border-brand-200 bg-brand-50",
            )}
            aria-label="카드 뒤집기"
          >
            {showFront ? (
              <span className="font-passage text-3xl font-bold text-slate-900 md:text-4xl">{cur.word}</span>
            ) : (
              <>
                <span className="text-xl font-bold text-slate-900 md:text-2xl">{cur.meaning}</span>
                {cur.example && front === "word" ? <span className="font-passage mt-3 text-sm text-slate-600">{cur.example}</span> : null}
              </>
            )}
            <span className="mt-4 text-xs text-slate-400">{known.has(cur.id) ? "✓ 외운 단어 · " : ""}눌러서 뒤집기</span>
          </button>
          <div className="mt-3 flex items-center gap-2">
            <button type="button" onClick={() => go(-1)} disabled={idx === 0} className="rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">
              ←
            </button>
            <span className="flex-1 text-center text-sm tabular-nums text-slate-500">
              {idx + 1} / {deck.length}
            </span>
            <button
              type="button"
              onClick={markKnown}
              className={cn("rounded-xl px-4 py-2.5 text-sm font-semibold", known.has(cur.id) ? "border border-slate-200 text-slate-600 hover:bg-slate-50" : "bg-green-600 text-white hover:bg-green-700")}
            >
              {known.has(cur.id) ? "다시 외울래요" : "외웠어요"}
            </button>
            <button type="button" onClick={() => go(1)} disabled={idx >= deck.length - 1} className="rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">
              →
            </button>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-8 text-center">
          <p className="text-lg font-bold text-green-800">🎉 모두 외웠어요!</p>
          <button type="button" onClick={() => save(new Set())} className="mt-3 text-sm font-semibold text-green-700 underline">
            처음부터 다시
          </button>
        </div>
      )}
    </div>
  );
}
