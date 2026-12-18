"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/components/ui";

type Pop = { word: string; x: number; y: number; meaning?: string };

function wordAt(x: number, y: number): string | null {
  const d = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  let node: Node | null = null;
  let offset = 0;
  if (d.caretPositionFromPoint) {
    const p = d.caretPositionFromPoint(x, y);
    if (p) {
      node = p.offsetNode;
      offset = p.offset;
    }
  } else if (d.caretRangeFromPoint) {
    const r = d.caretRangeFromPoint(x, y);
    if (r) {
      node = r.startContainer;
      offset = r.startOffset;
    }
  }
  if (!node || node.nodeType !== Node.TEXT_NODE) return null;
  const text = node.textContent ?? "";
  const isW = (c: string) => /[A-Za-z'’-]/.test(c);
  let s = offset;
  let e = offset;
  while (s > 0 && isW(text[s - 1])) s--;
  while (e < text.length && isW(text[e])) e++;
  const w = text.slice(s, e).replace(/^['’-]+|['’-]+$/g, "");
  return /[A-Za-z]{2,}/.test(w) ? w : null;
}

function lookup(vocab: Record<string, string>, w: string): string | undefined {
  const k = w.toLowerCase().replace(/’/g, "'");
  const cands = [k, k.replace(/'s$/, ""), k.replace(/(ies)$/, "y"), k.replace(/(es|s)$/, ""), k.replace(/(ed|d)$/, ""), k.replace(/ing$/, ""), k.replace(/ing$/, "e"), k.replace(/ly$/, "")];
  for (const c of cands) if (vocab[c]) return vocab[c];
  return undefined;
}

/** 복습 화면: 지문의 단어를 누르면 뜻·사전 링크 */
export function WordLookup({ vocab, children }: { vocab: Record<string, string>; children: ReactNode }) {
  const [on, setOn] = useState(true);
  const [pop, setPop] = useState<Pop | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pop) return;
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("[data-word-pop]")) setPop(null);
    };
    const t = setTimeout(() => document.addEventListener("click", close), 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener("click", close);
    };
  }, [pop]);

  return (
    <div className="relative">
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => setOn((v) => !v)}
          className={cn("rounded-full px-3 py-1 text-xs font-semibold", on ? "bg-brand-50 text-brand-700 ring-1 ring-brand-200" : "bg-slate-100 text-slate-500")}
        >
          📖 단어 눌러 뜻 보기 {on ? "켜짐" : "꺼짐"}
        </button>
      </div>
      <div
        ref={ref}
        onClick={(e) => {
          if (!on) return;
          const target = e.target as HTMLElement;
          if (target.closest("button,a,summary,input,textarea,[data-no-lookup]")) return;
          if (window.getSelection()?.toString()) return;
          const w = wordAt(e.clientX, e.clientY);
          if (!w) return;
          const box = ref.current!.getBoundingClientRect();
          // 팝업(폭 240px)이 영역 밖으로 나가지 않게 클릭할 때 위치를 맞춘다
          const x = Math.max(130, Math.min(e.clientX - box.left, box.width - 130));
          setPop({ word: w, x, y: e.clientY - box.top, meaning: lookup(vocab, w) });
        }}
      >
        {children}
      </div>
      {pop ? (
        <div
          data-word-pop
          className="absolute z-20 w-60 -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-xl"
          style={{ left: pop.x, top: pop.y + 14 }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <b className="font-passage text-base text-slate-900">{pop.word}</b>
            <button type="button" onClick={() => setPop(null)} className="text-slate-400" aria-label="닫기">
              ✕
            </button>
          </div>
          {pop.meaning ? <p className="mt-1 text-slate-700">{pop.meaning}</p> : <p className="mt-1 text-xs text-slate-400">이 지문의 단어 목록에는 없어요.</p>}
          <div className="mt-2 flex gap-2 text-xs font-semibold">
            <a href={`https://en.dict.naver.com/#/search?query=${encodeURIComponent(pop.word)}`} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">
              네이버 사전 ↗
            </a>
            <a href={`https://dic.daum.net/search.do?q=${encodeURIComponent(pop.word)}&dic=eng`} target="_blank" rel="noreferrer" className="text-sky-700 hover:underline">
              다음 사전 ↗
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}
