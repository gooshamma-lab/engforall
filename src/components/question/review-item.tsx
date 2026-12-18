import type { ReactNode } from "react";
import type { AnswerResponse } from "@/lib/types";
import { CHOICE_MARKS, choiceText, typeLabel } from "@/lib/question-types";
import { cn } from "@/components/ui";
import { InlineMarkup } from "./markup";
import { ExplanationBlock, QuestionBody, answerText, choiceLayout, type PView, type QView } from "./question-view";

export type ReviewAnswer = {
  id?: string;
  response: AnswerResponse | null;
  isCorrect: boolean | null;
  score: number | null;
  maxScore: number;
  aiScore?: number | null;
  aiFeedback?: string | null;
  confirmed?: boolean;
};

export function StatusMark({ a }: { a?: ReviewAnswer | null }) {
  if (!a || a.isCorrect === null)
    return <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700">?</span>;
  return a.isCorrect ? (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">○</span>
  ) : (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-100 text-sm font-bold text-red-600">✕</span>
  );
}

function ReviewChoices({ q, a }: { q: QView; a?: ReviewAnswer | null }) {
  const choices = q.content.choices ?? [];
  const correct = q.answer?.type === "choice" ? q.answer.value : null;
  const picked = a?.response?.choice ?? null;
  return (
    <ol className={cn("mt-3 text-[15px] leading-relaxed", choiceLayout(choices))}>
      {choices.map((ch, i) => {
        const n = i + 1;
        const isCorrect = n === correct;
        const isPicked = n === picked;
        return (
          <li
            key={i}
            className={cn(
              "flex gap-1.5 rounded px-1.5 py-0.5",
              isCorrect && "bg-emerald-50 font-semibold text-emerald-800 ring-1 ring-emerald-300",
              isPicked && !isCorrect && "bg-red-50 text-red-700 line-through decoration-red-400 ring-1 ring-red-300",
            )}
          >
            <span>{CHOICE_MARKS[i]}</span>
            <span className="font-passage">
              <InlineMarkup text={choiceText(ch, i)} />
            </span>
            {isPicked ? <span className="ml-auto shrink-0 text-xs font-bold no-underline">← 내 답</span> : null}
          </li>
        );
      })}
    </ol>
  );
}

function ReviewTyped({ q, a }: { q: QView; a?: ReviewAnswer | null }) {
  const r = a?.response;
  if (q.answer?.type === "text") {
    const labels = q.content.blankLabels ?? q.answer.values.map((_, i) => (q.answer!.type === "text" && q.answer!.values.length > 1 ? `(${i + 1})` : ""));
    return (
      <div className="mt-3 space-y-1.5 rounded-lg bg-slate-50 px-4 py-3 text-sm">
        {q.answer.values.map((acc, i) => (
          <div key={i} className="flex flex-wrap gap-x-3">
            {labels[i] ? <span className="font-semibold text-slate-500">{labels[i]}</span> : null}
            <span>
              내 답: <b className="font-passage">{r?.texts?.[i]?.trim() || <span className="text-slate-400">(빈칸)</span>}</b>
            </span>
            <span className="text-emerald-700">정답: {acc.join(" / ")}</span>
          </div>
        ))}
      </div>
    );
  }
  if (q.answer?.type === "essay") {
    return (
      <div className="mt-3 space-y-2 text-sm">
        <div className="rounded-lg bg-slate-50 px-4 py-3">
          <div className="mb-1 text-xs font-semibold text-slate-500">내 답</div>
          <p className="font-passage whitespace-pre-line text-[15px]">{r?.essay?.trim() || <span className="text-slate-400">(답을 쓰지 않았어요)</span>}</p>
        </div>
        {a?.aiFeedback ? (
          <div className="rounded-lg border border-violet-200 bg-violet-50/60 px-4 py-3">
            <div className="mb-1 text-xs font-semibold text-violet-700">
              {a.confirmed ? "선생님 피드백" : "AI 1차 채점"}
              {a.aiScore != null && !a.confirmed ? ` · ${a.aiScore}/${a.maxScore}점 (선생님 확인 전)` : ""}
            </div>
            <p className="text-slate-700">{a.aiFeedback}</p>
          </div>
        ) : null}
      </div>
    );
  }
  return null;
}

/** 채점 결과 한 문항 (학생 복습 화면 · 선생님 답안 보기 공용) */
export function ReviewItem({
  no,
  q,
  passage,
  showPassage = true,
  a,
  showExplanation = true,
  slot,
}: {
  no: number;
  q: QView;
  passage?: PView | null;
  showPassage?: boolean;
  a?: ReviewAnswer | null;
  showExplanation?: boolean;
  /** 선생님 채점 폼 등 */
  slot?: ReactNode;
}) {
  const wrong = a?.isCorrect === false;
  return (
    <div id={`q-${q.id}`} className="scroll-mt-20">
      <div className="mb-2 flex items-start gap-2.5">
        <StatusMark a={a} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">{typeLabel(q.type)}</span>
            <span className="tabular-nums">
              {a?.score ?? "-"}/{a?.maxScore ?? "-"}점
            </span>
          </div>
          <p className="mt-0.5 font-semibold text-slate-900">
            {no}. <InlineMarkup text={q.content.instruction} />
          </p>
        </div>
      </div>
      <div className="pl-9">
        <QuestionBody q={q} passage={passage} showPassage={showPassage} choiceSlot={q.format === "mcq" ? <ReviewChoices q={q} a={a} /> : <ReviewTyped q={q} a={a} />} />
        {slot}
        {showExplanation ? (
          <details open={wrong} className="mt-3 rounded-lg border border-slate-200 bg-white">
            <summary className="cursor-pointer select-none px-4 py-2.5 text-sm font-semibold text-slate-700">
              해설 보기{" "}
              {q.answer?.type !== "essay" ? <span className="font-normal text-slate-400">· 정답 {answerText(q.answer)}</span> : null}
            </summary>
            <div className="border-t border-slate-100 px-4 py-3">
              <ExplanationBlock q={q} passage={passage} />
            </div>
          </details>
        ) : null}
      </div>
    </div>
  );
}
