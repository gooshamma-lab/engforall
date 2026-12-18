"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { AnswerResponse, QuestionContent } from "@/lib/types";
import { CHOICE_MARKS, choiceText } from "@/lib/question-types";
import { QuestionBody, choiceLayout, type PView } from "@/components/question/question-view";
import { InlineMarkup } from "@/components/question/markup";
import { Spinner } from "@/components/forms";
import { buttonClass, cn } from "@/components/ui";
import { saveDraft, submitSolve } from "@/server/student-actions";

export type SolveItem = {
  no: number;
  qid: string;
  type: string;
  typeLabel: string;
  format: "mcq" | "short" | "essay";
  content: QuestionContent;
  passage: PView | null;
  sharedPassage: boolean;
  points: number;
  threePoint: boolean;
  blanks: number;
};

type Responses = Record<string, AnswerResponse>;
type Tool = "none" | "pen";

function answered(r?: AnswerResponse) {
  if (!r) return false;
  return r.choice != null || (r.texts?.some((t) => t?.trim()) ?? false) || !!r.essay?.trim();
}

/* ───────── 형광펜: CSS Custom Highlight API (지원 안 하면 <mark>로 감싸기) ───────── */
type HighlightLike = { add(r: Range): void; delete(r: Range): boolean; forEach(cb: (r: AbstractRange) => void): void };
function useHighlighter() {
  const reg = useRef<HighlightLike | null>(null);
  useEffect(() => {
    const css = globalThis.CSS as unknown as { highlights?: Map<string, unknown> };
    const H = (globalThis as unknown as { Highlight?: new () => HighlightLike }).Highlight;
    if (css?.highlights && H) {
      reg.current = new H();
      css.highlights.set("enq-pen", reg.current);
      return () => void css.highlights?.delete("enq-pen");
    }
  }, []);
  const add = useCallback((range: Range) => {
    if (reg.current) return reg.current.add(range);
    try {
      const mark = document.createElement("mark");
      mark.className = "enq-pen-mark";
      mark.appendChild(range.extractContents());
      range.insertNode(mark);
    } catch {
      /* 여러 문단에 걸친 선택은 무시 */
    }
  }, []);
  const clearIn = useCallback((el: HTMLElement) => {
    if (reg.current) {
      const del: Range[] = [];
      reg.current.forEach((r) => {
        if (r instanceof Range && r.intersectsNode(el)) del.push(r);
      });
      del.forEach((r) => reg.current!.delete(r));
    }
    el.querySelectorAll("mark.enq-pen-mark").forEach((m) => m.replaceWith(...Array.from(m.childNodes)));
  }, []);
  return { add, clearIn };
}

/* ───────── 메인 ───────── */
export function Solver({
  submissionId,
  title,
  subtitle,
  items,
  initial,
  deadlineAt,
  mode: initialMode,
  exitHref,
}: {
  submissionId: string;
  title: string;
  subtitle: string;
  items: SolveItem[];
  initial: Responses;
  deadlineAt: string | null;
  mode: "online" | "paper";
  exitHref: string;
}) {
  const router = useRouter();
  const storageKey = `enq-solve-${submissionId}`;
  const [responses, setResponses] = useState<Responses>(initial);
  const [current, setCurrent] = useState(0);
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [eliminated, setEliminated] = useState<Record<string, number[]>>({});
  const [tool, setTool] = useState<Tool>("none");
  const [mode, setMode] = useState(initialMode);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const dirty = useRef<Set<string>>(new Set());
  const respRef = useRef(responses);
  useEffect(() => {
    respRef.current = responses;
  }, [responses]);
  const areaRef = useRef<HTMLDivElement>(null);
  const pen = useHighlighter();

  // 로컬 백업 복원 (네트워크가 끊겼던 경우)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const local = JSON.parse(raw) as { r: Responses; f?: string[] };
        // 브라우저 저장소는 화면을 그린 뒤에만 읽을 수 있어 effect 안에서 복원한다
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setResponses((prev) => ({ ...local.r, ...prev, ...Object.fromEntries(Object.entries(local.r).filter(([k]) => !answered(prev[k]))) }));
        if (local.f) setFlags(new Set(local.f));
      }
    } catch {
      /* noop */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flush = useCallback(async () => {
    if (!dirty.current.size) return;
    const ids = [...dirty.current];
    dirty.current.clear();
    const patch: Responses = {};
    for (const id of ids) patch[id] = respRef.current[id] ?? {};
    setSaveState("saving");
    try {
      const r = await saveDraft(submissionId, patch);
      setSaveState(r.ok ? "saved" : "error");
    } catch {
      ids.forEach((i) => dirty.current.add(i));
      setSaveState("error");
    }
  }, [submissionId]);

  // 자동 저장 (1.5초 디바운스)
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ r: responses, f: [...flags] }));
    } catch {
      /* noop */
    }
    if (!dirty.current.size) return;
    const t = setTimeout(flush, 1500);
    return () => clearTimeout(t);
  }, [responses, flags, flush, storageKey]);

  const update = (qid: string, patch: AnswerResponse) => {
    dirty.current.add(qid);
    setResponses((prev) => ({ ...prev, [qid]: { ...prev[qid], ...patch } }));
  };

  const doSubmit = useCallback(async () => {
    setSubmitting(true);
    try {
      const r = await submitSolve(submissionId, respRef.current);
      if (!r.ok) throw new Error(r.error);
      localStorage.removeItem(storageKey);
      router.replace(`/s/results/${submissionId}`);
    } catch (e) {
      setSubmitting(false);
      alert((e as Error).message || "제출하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.");
    }
  }, [router, storageKey, submissionId]);

  // 타이머
  const deadline = deadlineAt ? new Date(deadlineAt).getTime() : null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadline]);
  const remain = deadline ? Math.max(0, Math.floor((deadline - now) / 1000)) : null;
  const autoSubmitted = useRef(false);
  useEffect(() => {
    if (remain === 0 && !autoSubmitted.current) {
      autoSubmitted.current = true;
      alert("시간이 다 됐어요. 지금까지 쓴 답으로 제출할게요.");
      void doSubmit();
    }
  }, [remain, doSubmit]);

  // 키보드: ←/→ 이동, 1~5 선택
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || mode !== "online") return;
      if (e.key === "ArrowRight") setCurrent((c) => Math.min(items.length - 1, c + 1));
      if (e.key === "ArrowLeft") setCurrent((c) => Math.max(0, c - 1));
      const it = items[current];
      if (it?.format === "mcq" && /^[1-5]$/.test(e.key)) update(it.qid, { choice: Number(e.key) });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, items, mode]);

  // 형광펜: 선택이 끝나면 칠한다
  useEffect(() => {
    if (tool !== "pen") return;
    const area = areaRef.current;
    if (!area) return;
    const onUp = () =>
      setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) return;
        const r = sel.getRangeAt(0);
        if (!area.contains(r.commonAncestorContainer)) return;
        pen.add(r.cloneRange());
        sel.removeAllRanges();
      }, 20);
    area.addEventListener("pointerup", onUp);
    area.addEventListener("touchend", onUp);
    return () => {
      area.removeEventListener("pointerup", onUp);
      area.removeEventListener("touchend", onUp);
    };
  }, [tool, pen]);

  // 나가기 전에 저장
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  const answeredCount = items.filter((it) => answered(responses[it.qid])).length;
  const unanswered = items.filter((it) => !answered(responses[it.qid]));
  const it = items[current];

  const toggleFlag = (qid: string) =>
    setFlags((prev) => {
      const n = new Set(prev);
      if (n.has(qid)) n.delete(qid);
      else n.add(qid);
      return n;
    });

  return (
    <div className="min-h-screen bg-slate-50">
      {/* 상단 바 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center gap-3 px-3 md:px-6">
          <Link href={exitHref} onClick={() => void flush()} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="나가기">
            ✕
          </Link>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-slate-900">{title}</div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{subtitle}</span>
              <span>·</span>
              <span className="tabular-nums">
                {answeredCount}/{items.length} 답함
              </span>
              <span className="hidden sm:inline">
                {saveState === "saving" ? "· 저장 중…" : saveState === "saved" ? "· 저장됨" : saveState === "error" ? "· ⚠️ 저장 실패(자동 재시도)" : ""}
              </span>
            </div>
          </div>
          {remain !== null ? (
            <div
              className={cn(
                "rounded-lg px-2.5 py-1 font-mono text-sm font-bold tabular-nums",
                remain < 60 ? "animate-pulse bg-red-100 text-red-700" : remain < 300 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700",
              )}
              aria-label="남은 시간"
            >
              {String(Math.floor(remain / 60)).padStart(2, "0")}:{String(remain % 60).padStart(2, "0")}
            </div>
          ) : null}
          <button type="button" onClick={() => setConfirmOpen(true)} className={buttonClass("primary", "sm")} disabled={submitting}>
            제출
          </button>
        </div>
        <div className="h-1 bg-slate-100">
          <div className="h-full bg-brand-500 transition-all" style={{ width: `${(answeredCount / Math.max(1, items.length)) * 100}%` }} />
        </div>
      </header>

      {/* 모드 전환 */}
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 pt-3 md:px-6">
        <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-sm font-semibold">
          {(["online", "paper"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn("rounded-md px-3 py-1.5", mode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}
            >
              {m === "online" ? "📱 화면으로 풀기" : "📝 종이 답 입력"}
            </button>
          ))}
        </div>
        {mode === "online" ? (
          <div className="flex items-center gap-1">
            <ToolButton active={tool === "pen"} onClick={() => setTool(tool === "pen" ? "none" : "pen")} label="형광펜">
              🖍️
            </ToolButton>
            <ToolButton onClick={() => areaRef.current && pen.clearIn(areaRef.current.querySelector(`[data-q="${it.qid}"]`) as HTMLElement)} label="지우개">
              🧽
            </ToolButton>
            <ToolButton active={flags.has(it.qid)} onClick={() => toggleFlag(it.qid)} label="문제 표시">
              {flags.has(it.qid) ? "⭐" : "☆"}
            </ToolButton>
          </div>
        ) : null}
      </div>
      {tool === "pen" && mode === "online" ? (
        <p className="mx-auto max-w-4xl px-3 pt-2 text-xs text-amber-700 md:px-6">형광펜 켜짐 — 지문에서 칠할 부분을 드래그하세요.</p>
      ) : null}

      {mode === "online" ? (
        <main className="mx-auto max-w-4xl px-3 pb-40 pt-3 md:px-6">
          <div ref={areaRef} className={cn(tool === "pen" && "cursor-text")}>
            {items.map((q, i) => (
              <section key={q.qid} data-q={q.qid} hidden={i !== current} className="rounded-xl border border-slate-200 bg-white p-4 shadow-card md:p-7">
                <div className="mb-3 flex items-center gap-2 text-xs text-slate-500">
                  <span className="rounded bg-brand-50 px-1.5 py-0.5 font-semibold text-brand-700">{q.typeLabel}</span>
                  {flags.has(q.qid) ? <span>⭐ 표시한 문제</span> : null}
                </div>
                <p className="mb-3 text-[15px] font-semibold leading-relaxed text-slate-900">
                  {q.no}. <InlineMarkup text={q.content.instruction} />
                  {q.threePoint ? <span className="ml-1 font-normal text-slate-500">[3점]</span> : null}
                </p>
                <QuestionBody
                  q={{ id: q.qid, type: q.type, format: q.format, content: q.content }}
                  passage={q.passage}
                  choiceSlot={
                    q.format === "mcq" ? (
                      <Choices
                        item={q}
                        value={responses[q.qid]?.choice}
                        eliminated={eliminated[q.qid] ?? []}
                        onPick={(n) => update(q.qid, { choice: responses[q.qid]?.choice === n ? undefined : n })}
                        onEliminate={(n) =>
                          setEliminated((prev) => {
                            const cur = new Set(prev[q.qid] ?? []);
                            if (cur.has(n)) cur.delete(n);
                            else cur.add(n);
                            return { ...prev, [q.qid]: [...cur] };
                          })
                        }
                      />
                    ) : (
                      <TypedAnswer item={q} value={responses[q.qid]} onChange={(p) => update(q.qid, p)} />
                    )
                  }
                />
              </section>
            ))}
          </div>
        </main>
      ) : (
        <PaperSheet items={items} responses={responses} update={update} />
      )}

      {/* 하단 이동 바 */}
      {mode === "online" ? (
        <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-4xl items-center gap-2 px-3 py-2.5 md:px-6">
            <button type="button" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0} className={buttonClass("outline", "lg", "flex-1 sm:flex-none sm:w-32")}>
              ← 이전
            </button>
            <button type="button" onClick={() => setPaletteOpen((v) => !v)} className="flex-1 rounded-lg py-2 text-center text-sm font-semibold text-slate-700 hover:bg-slate-100">
              <span className="tabular-nums">
                {current + 1} / {items.length}
              </span>{" "}
              <span className="text-slate-400">▦</span>
            </button>
            {current < items.length - 1 ? (
              <button type="button" onClick={() => setCurrent((c) => Math.min(items.length - 1, c + 1))} className={buttonClass("secondary", "lg", "flex-1 sm:flex-none sm:w-32")}>
                다음 →
              </button>
            ) : (
              <button type="button" onClick={() => setConfirmOpen(true)} className={buttonClass("primary", "lg", "flex-1 sm:flex-none sm:w-32")}>
                제출하기
              </button>
            )}
          </div>
          {paletteOpen ? (
            <div className="mx-auto max-h-64 max-w-4xl overflow-y-auto border-t border-slate-100 px-3 pb-3 pt-2 md:px-6">
              <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-12">
                {items.map((q, i) => (
                  <button
                    key={q.qid}
                    type="button"
                    onClick={() => {
                      setCurrent(i);
                      setPaletteOpen(false);
                    }}
                    className={cn(
                      "relative h-10 rounded-lg text-sm font-semibold tabular-nums",
                      answered(responses[q.qid]) ? "bg-navy text-white" : "bg-slate-100 text-slate-700",
                      i === current && "ring-2 ring-brand-500 ring-offset-1",
                    )}
                  >
                    {q.no}
                    {flags.has(q.qid) ? <span className="absolute -right-1 -top-1 text-xs">⭐</span> : null}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </nav>
      ) : (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white p-3">
          <div className="mx-auto max-w-4xl">
            <button type="button" onClick={() => setConfirmOpen(true)} className={buttonClass("primary", "lg", "w-full")}>
              답안 제출하기
            </button>
          </div>
        </div>
      )}

      {/* 제출 확인 */}
      {confirmOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">제출할까요?</h2>
            {unanswered.length ? (
              <p className="mt-2 text-sm text-slate-600">
                아직 답하지 않은 문제가 <b className="text-red-600">{unanswered.length}개</b> 있어요:{" "}
                <span className="tabular-nums">{unanswered.slice(0, 12).map((u) => u.no).join(", ")}{unanswered.length > 12 ? " …" : ""}</span>
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-600">모든 문제에 답했어요. 제출하면 바로 채점돼요.</p>
            )}
            {flags.size ? <p className="mt-1 text-sm text-amber-700">⭐ 표시한 문제가 {flags.size}개 있어요.</p> : null}
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setConfirmOpen(false)} className={buttonClass("outline", "lg", "flex-1")} disabled={submitting}>
                계속 풀기
              </button>
              <button type="button" onClick={doSubmit} className={buttonClass("primary", "lg", "flex-1")} disabled={submitting}>
                {submitting ? <Spinner /> : null} 제출
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ToolButton({ active, onClick, label, children }: { active?: boolean; onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={label}
      className={cn(
        "flex h-9 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold",
        active ? "bg-amber-100 text-amber-900 ring-1 ring-amber-300" : "text-slate-600 hover:bg-slate-200/70",
      )}
    >
      <span>{children}</span>
      <span className="hidden text-xs sm:inline">{label}</span>
    </button>
  );
}

function Choices({
  item,
  value,
  eliminated,
  onPick,
  onEliminate,
}: {
  item: SolveItem;
  value?: number;
  eliminated: number[];
  onPick: (n: number) => void;
  onEliminate: (n: number) => void;
}) {
  const choices = item.content.choices ?? [];
  const layout = choiceLayout(choices);
  const wide = layout.includes("grid-cols-1 gap-y-1") || layout.includes("sm:grid-cols-2");
  return (
    <div className={cn("mt-4", wide ? "space-y-2" : "grid grid-cols-1 gap-2 sm:grid-cols-5")}>
      {choices.map((ch, i) => {
        const n = i + 1;
        const off = eliminated.includes(n);
        const on = value === n;
        return (
          <div key={i} className="flex items-stretch gap-1">
            <button
              type="button"
              onClick={() => onPick(n)}
              aria-pressed={on}
              className={cn(
                "flex flex-1 items-start gap-2 rounded-xl border px-3.5 py-3 text-left text-[15px] leading-snug transition",
                on ? "border-navy bg-navy text-white" : "border-slate-200 bg-white hover:border-brand-300 hover:bg-brand-50/50",
                off && !on && "opacity-40",
              )}
            >
              <span className={cn("shrink-0 font-semibold", on ? "text-white" : "text-slate-500")}>{CHOICE_MARKS[i]}</span>
              <span className={cn("font-passage", off && "line-through")}>
                <InlineMarkup text={choiceText(ch, i)} />
              </span>
            </button>
            <button
              type="button"
              onClick={() => onEliminate(n)}
              aria-label={`${n}번 선택지 지우기`}
              title="선택지 지우기"
              className={cn("w-9 shrink-0 rounded-lg text-xs text-slate-400 hover:bg-slate-100", off && "bg-slate-100 text-slate-600")}
            >
              {off ? "↺" : "✕"}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function TypedAnswer({ item, value, onChange }: { item: SolveItem; value?: AnswerResponse; onChange: (p: AnswerResponse) => void }) {
  const c = item.content;
  if (item.format === "essay") {
    const text = value?.essay ?? "";
    return (
      <div className="mt-4">
        {c.wordBank?.length ? <WordBank words={c.wordBank} current={text} onAdd={(w) => onChange({ essay: (text.trim() + " " + w).trim() })} onUndo={() => onChange({ essay: text.trim().split(/\s+/).slice(0, -1).join(" ") })} /> : null}
        <textarea
          value={text}
          onChange={(e) => onChange({ essay: e.target.value })}
          rows={4}
          spellCheck={false}
          autoCapitalize="off"
          placeholder="영어로 답을 쓰세요"
          className="font-passage w-full rounded-xl border border-slate-300 px-3.5 py-3 text-[16px] leading-relaxed focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
        <div className="mt-1 text-right text-xs text-slate-400">{text.trim() ? text.trim().split(/\s+/).length : 0}단어</div>
      </div>
    );
  }
  const n = Math.max(1, item.blanks);
  const texts = value?.texts ?? [];
  const set = (i: number, v: string) => {
    const next = Array.from({ length: n }, (_, j) => texts[j] ?? "");
    next[i] = v;
    onChange({ texts: next });
  };
  return (
    <div className="mt-4 space-y-2">
      {c.wordBank?.length && n === 1 ? (
        <WordBank words={c.wordBank} current={texts[0] ?? ""} onAdd={(w) => set(0, ((texts[0] ?? "").trim() + " " + w).trim())} onUndo={() => set(0, (texts[0] ?? "").trim().split(/\s+/).slice(0, -1).join(" "))} />
      ) : null}
      {Array.from({ length: n }, (_, i) => (
        <label key={i} className="flex items-center gap-2">
          {n > 1 || c.blankLabels?.[i] ? <span className="w-10 shrink-0 text-sm font-semibold text-slate-500">{c.blankLabels?.[i] ?? `(${i + 1})`}</span> : null}
          <input
            value={texts[i] ?? ""}
            onChange={(e) => set(i, e.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            placeholder="답 입력"
            className="font-passage h-12 w-full rounded-xl border border-slate-300 px-3.5 text-[16px] focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </label>
      ))}
    </div>
  );
}

function WordBank({ words, current, onAdd, onUndo }: { words: string[]; current: string; onAdd: (w: string) => void; onUndo: () => void }) {
  const used = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of current.toLowerCase().split(/\s+/).filter(Boolean)) counts.set(w, (counts.get(w) ?? 0) + 1);
    return counts;
  }, [current]);
  const seen = new Map<string, number>();
  return (
    <div className="mb-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3">
      <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
        <span>단어를 눌러 순서대로 넣어요</span>
        <button type="button" onClick={onUndo} className="font-semibold text-slate-600 hover:text-brand-700">
          ↶ 한 단어 지우기
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {words.map((w, i) => {
          const k = w.toLowerCase();
          const idx = (seen.get(k) ?? 0) + 1;
          seen.set(k, idx);
          const isUsed = (used.get(k) ?? 0) >= idx;
          return (
            <button
              key={i}
              type="button"
              disabled={isUsed}
              onClick={() => onAdd(w)}
              className="font-passage rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[15px] hover:border-brand-400 disabled:opacity-30"
            >
              {w}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 종이로 푼 뒤 답만 입력 (OMR) */
function PaperSheet({ items, responses, update }: { items: SolveItem[]; responses: Responses; update: (qid: string, p: AnswerResponse) => void }) {
  return (
    <main className="mx-auto max-w-2xl px-3 pb-28 pt-3 md:px-6">
      <div className="rounded-xl border border-slate-200 bg-white shadow-card">
        <div className="border-b border-slate-100 px-4 py-3 text-sm text-slate-600">종이에 푼 답을 번호에 맞춰 입력하세요.</div>
        <ol className="divide-y divide-slate-100">
          {items.map((q) => {
            const r = responses[q.qid];
            return (
              <li key={q.qid} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                <span className="w-9 font-bold tabular-nums text-slate-800">{q.no}</span>
                {q.format === "mcq" ? (
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => update(q.qid, { choice: r?.choice === n ? undefined : n })}
                        aria-pressed={r?.choice === n}
                        className={cn(
                          "h-9 w-9 rounded-full border text-sm font-semibold tabular-nums",
                          r?.choice === n ? "border-navy bg-navy text-white" : "border-slate-300 text-slate-600 hover:border-navy",
                        )}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                ) : q.format === "short" ? (
                  <div className="flex flex-1 flex-wrap gap-2">
                    {Array.from({ length: Math.max(1, q.blanks) }, (_, i) => (
                      <input
                        key={i}
                        value={r?.texts?.[i] ?? ""}
                        onChange={(e) => {
                          const next = Array.from({ length: Math.max(1, q.blanks) }, (_, j) => r?.texts?.[j] ?? "");
                          next[i] = e.target.value;
                          update(q.qid, { texts: next });
                        }}
                        placeholder={q.content.blankLabels?.[i] ?? (q.blanks > 1 ? `(${i + 1})` : "답")}
                        autoCapitalize="off"
                        spellCheck={false}
                        className="font-passage h-9 min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 text-[15px]"
                      />
                    ))}
                  </div>
                ) : (
                  <textarea
                    value={r?.essay ?? ""}
                    onChange={(e) => update(q.qid, { essay: e.target.value })}
                    rows={2}
                    placeholder="서술형 답"
                    autoCapitalize="off"
                    spellCheck={false}
                    className="font-passage min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-[15px]"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </main>
  );
}
