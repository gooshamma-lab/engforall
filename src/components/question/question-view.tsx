import type { ReactNode } from "react";
import type { QuestionAnswer, QuestionContent, QuestionExplanation, PassagePart, VocabEntry } from "@/lib/types";
import { CHOICE_MARKS, choiceText } from "@/lib/question-types";
import { Markup, InlineMarkup } from "./markup";
import { ChartView } from "./chart-view";
import { cn } from "@/components/ui";

export type QView = {
  id: string;
  type: string;
  format: string;
  content: QuestionContent;
  answer?: QuestionAnswer;
  explanation?: QuestionExplanation | null;
};

export type PView = {
  id: string;
  body: string;
  parts?: PassagePart[] | null;
  translation?: string | null;
  vocab?: VocabEntry[] | null;
};

export function choiceLayout(choices: string[]) {
  // 한글은 영문보다 넓으므로 2칸으로 센다
  const width = (c: string) => [...c.replace(/<[^>]+>/g, "")].reduce((n, ch) => n + (/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/.test(ch) ? 2 : 1), 0);
  const max = Math.max(...choices.map(width));
  if (max <= 6) return "grid grid-cols-3 sm:grid-cols-5 gap-x-4 gap-y-1";
  if (max <= 13) return "grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1";
  if (max <= 26) return "grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1";
  return "grid grid-cols-1 gap-y-1";
}

export function GivenBox({ label, text }: { label?: string; text: string }) {
  return (
    <div className="avoid-break my-3 border border-slate-500 px-4 py-3">
      {label ? <div className="mb-1 text-center text-xs font-semibold text-slate-600">{label}</div> : null}
      <Markup text={text} />
    </div>
  );
}

export function PassageBlock({ passage, override }: { passage?: PView | null; override?: string }) {
  if (override) return <Markup text={override} />;
  if (!passage) return null;
  if (passage.parts?.length) {
    return (
      <div className="space-y-3">
        {passage.body ? <Markup text={passage.body} /> : null}
        {passage.parts.map((p) => (
          <div key={p.label}>
            <div className="mb-0.5 text-center text-sm font-bold">({p.label})</div>
            <Markup text={p.text} />
          </div>
        ))}
      </div>
    );
  }
  return <Markup text={passage.body} />;
}

export function Footnotes({ items }: { items?: VocabEntry[] }) {
  if (!items?.length) return null;
  return (
    <p className="mt-1 text-right text-[13px] text-slate-600">
      {items.map((f, i) => (
        <span key={i} className="ml-3 inline-block">
          * {f.word}: {f.meaning}
        </span>
      ))}
    </p>
  );
}

/** 문제 본문(발문 제외) — 지문, 박스, 도표, 선택지 */
export function QuestionBody({
  q,
  passage,
  showPassage = true,
  choiceSlot,
}: {
  q: QView;
  passage?: PView | null;
  showPassage?: boolean;
  /** 선택지를 대체할 렌더러 (풀이 화면) */
  choiceSlot?: ReactNode;
}) {
  const c = q.content;
  const givenTop = c.given && (c.givenPosition ?? "top") === "top";
  const givenBottom = c.given && c.givenPosition === "bottom";
  return (
    <div>
      {givenTop ? <GivenBox label={c.given!.label} text={c.given!.text} /> : null}
      {c.chart ? <ChartView spec={c.chart} /> : null}
      {c.table ? (
        <div className="my-3 overflow-x-auto">
          {c.table.caption ? <div className="mb-1 text-center text-sm font-semibold">{c.table.caption}</div> : null}
          <table className="mx-auto border-collapse text-sm">
            <thead>
              <tr>
                {c.table.headers.map((h, i) => (
                  <th key={i} className="border border-slate-400 bg-slate-50 px-3 py-1.5 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {c.table.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((cell, j) => (
                    <td key={j} className="border border-slate-400 px-3 py-1.5 text-center">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {c.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.imageUrl} alt="문제 이미지" className="mx-auto my-3 max-h-96 rounded border border-slate-200" />
      ) : null}
      {showPassage ? <PassageBlock passage={passage} override={c.passage} /> : null}
      {c.orderParts?.length ? (
        <div className="mt-3 space-y-2">
          {c.orderParts.map((p) => (
            <div key={p.label} className="flex gap-2">
              <span className="pt-[1px] font-bold">({p.label})</span>
              <Markup text={p.text} className="passage flex-1" />
            </div>
          ))}
        </div>
      ) : null}
      <Footnotes items={c.footnotes} />
      {givenBottom ? (
        <>
          <div className="my-2 text-center text-lg leading-none text-slate-500">↓</div>
          <GivenBox label={c.given!.label} text={c.given!.text} />
        </>
      ) : null}
      {c.conditions?.length ? (
        <div className="avoid-break my-3 rounded border border-slate-400 px-4 py-2 text-sm">
          <div className="mb-1 font-semibold">&lt;조건&gt;</div>
          <ul className="space-y-0.5">
            {c.conditions.map((x, i) => (
              <li key={i}>· {x}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {c.wordBank?.length && !choiceSlot ? (
        <div className="my-3 flex flex-wrap gap-1.5 rounded border border-dashed border-slate-400 px-3 py-2 text-[15px]">
          {c.wordBank.map((w, i) => (
            <span key={i} className="font-passage">
              {w}
              {i < c.wordBank!.length - 1 ? " /" : ""}
            </span>
          ))}
        </div>
      ) : null}
      {choiceSlot ??
        (c.choices?.length ? (
          <ol className={cn("mt-3 text-[15px] leading-relaxed", choiceLayout(c.choices))}>
            {c.choices.map((ch, i) => (
              <li key={i} className="flex gap-1.5">
                <span>{CHOICE_MARKS[i]}</span>
                <span className="font-passage">
                  <InlineMarkup text={choiceText(ch, i)} />
                </span>
              </li>
            ))}
          </ol>
        ) : null)}
    </div>
  );
}

export function answerText(a?: QuestionAnswer, choices?: string[]): string {
  if (!a) return "";
  if (a.type === "choice") return CHOICE_MARKS[a.value - 1] ?? String(a.value);
  if (a.type === "text") return a.values.map((v) => v[0]).join(" / ");
  return a.model;
  void choices;
}

export function ExplanationBlock({ q, passage, compact }: { q: QView; passage?: PView | null; compact?: boolean }) {
  const e = q.explanation;
  const translation = e?.translation ?? passage?.translation;
  const vocab = e?.vocab?.length ? e.vocab : passage?.vocab;
  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-700">
      <div>
        <span className="mr-2 rounded bg-navy px-1.5 py-0.5 text-xs font-bold text-white">정답</span>
        <b className="text-slate-900">{answerText(q.answer, q.content.choices)}</b>
        {q.answer?.type === "essay" && q.answer.rubric ? (
          <p className="mt-1 text-xs text-slate-500">채점 기준: {q.answer.rubric}</p>
        ) : null}
      </div>
      {e?.rationale ? (
        <div>
          <div className="mb-0.5 text-xs font-bold text-brand-700">해설</div>
          <p className="whitespace-pre-line">{e.rationale}</p>
        </div>
      ) : null}
      {e?.choiceNotes?.length ? (
        <ul className="space-y-0.5 text-[13px] text-slate-600">
          {e.choiceNotes.map((n, i) => (
            <li key={i}>
              {CHOICE_MARKS[i]} {n}
            </li>
          ))}
        </ul>
      ) : null}
      {!compact && translation ? (
        <div>
          <div className="mb-0.5 text-xs font-bold text-brand-700">해석</div>
          <p className="whitespace-pre-line text-slate-600">{translation}</p>
        </div>
      ) : null}
      {!compact && vocab?.length ? (
        <div>
          <div className="mb-0.5 text-xs font-bold text-brand-700">어휘</div>
          <p className="text-slate-600">
            {vocab.map((v, i) => (
              <span key={i} className="mr-3 inline-block">
                <b className="font-semibold text-slate-800">{v.word}</b> {v.meaning}
              </span>
            ))}
          </p>
        </div>
      ) : null}
    </div>
  );
}
