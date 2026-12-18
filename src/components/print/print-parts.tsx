import { Fragment, type ReactNode } from "react";
import { CHOICE_MARKS } from "@/lib/question-types";
import { InlineMarkup } from "@/components/question/markup";
import { ExplanationBlock, PassageBlock, QuestionBody, answerText, type PView, type QView } from "@/components/question/question-view";

export function SheetHeader({
  academyName,
  logoUrl,
  title,
  subtitle,
  className,
  date,
  totalPoints,
  questionCount,
  showNameFields = true,
}: {
  academyName: string;
  logoUrl?: string | null;
  title: string;
  subtitle?: string;
  className?: string;
  date?: string;
  totalPoints?: number;
  questionCount?: number;
  showNameFields?: boolean;
}) {
  return (
    <header className="mb-5 border-b-2 border-slate-900 pb-3">
      <div className="flex items-center justify-between gap-3 text-[9pt] text-slate-600">
        <div className="flex items-center gap-2">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="h-7 w-auto" />
          ) : null}
          <span className="font-semibold text-slate-800">{academyName}</span>
        </div>
        <span>{date}</span>
      </div>
      <h1 className="mt-2 text-center text-[17pt] font-bold tracking-tight text-slate-900">{title}</h1>
      {subtitle ? <p className="mt-0.5 text-center text-[9.5pt] text-slate-600">{subtitle}</p> : null}
      {showNameFields ? (
        <div className="mt-3 flex flex-wrap items-end justify-end gap-x-6 gap-y-1 text-[9.5pt]">
          {questionCount ? (
            <span className="mr-auto text-slate-600">
              {questionCount}문항{totalPoints ? ` · ${totalPoints}점` : ""}
            </span>
          ) : null}
          <span>
            반 <span className="inline-block w-24 border-b border-slate-500 text-center">{className ?? ""}</span>
          </span>
          <span>
            이름 <span className="inline-block w-24 border-b border-slate-500" />
          </span>
          <span>
            점수 <span className="inline-block w-14 border-b border-slate-500" />
            {totalPoints ? ` / ${totalPoints}` : ""}
          </span>
        </div>
      ) : null}
    </header>
  );
}

export type PrintItem = { no: number; q: QView; passage: PView | null; points: number; threePoint?: boolean };
export type PrintGroup = { passage: PView | null; shared: boolean; items: PrintItem[] };

function AnswerSpace({ q }: { q: QView }) {
  if (q.format === "mcq") return null;
  if (q.format === "short") {
    const n = q.answer?.type === "text" ? q.answer.values.length : 1;
    return (
      <div className="mt-2 space-y-1.5 text-[9.5pt]">
        {Array.from({ length: n }, (_, i) => (
          <div key={i} className="flex items-end gap-2">
            <span>{q.content.blankLabels?.[i] ?? (n > 1 ? `(${i + 1})` : "답:")}</span>
            <span className="h-5 flex-1 border-b border-slate-400" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="mt-2">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-7 border-b border-slate-300" />
      ))}
    </div>
  );
}

export function QuestionPrint({ it, showPassage }: { it: PrintItem; showPassage: boolean }) {
  return (
    <div className="q-block">
      <p className="mb-1.5 text-[10pt] font-semibold leading-snug">
        {it.no}. <InlineMarkup text={it.q.content.instruction} />
        {it.threePoint ? <span className="font-normal"> [3점]</span> : null}
      </p>
      <div className="passage-wrap">
        <QuestionBody q={it.q} passage={it.passage} showPassage={showPassage} />
      </div>
      <AnswerSpace q={it.q} />
    </div>
  );
}

export function GroupPrint({ g, children }: { g: PrintGroup; children?: ReactNode }) {
  const range = g.items.length > 1 ? `${g.items[0].no}~${g.items[g.items.length - 1].no}` : `${g.items[0].no}`;
  if (!g.shared) return <>{g.items.map((it) => <QuestionPrint key={it.q.id} it={it} showPassage />)}</>;
  return (
    <>
      <div className="group-head mb-1.5 text-[10pt] font-bold">[{range}] 다음 글을 읽고, 물음에 답하시오.</div>
      <div className="mb-4 break-inside-avoid-column">
        <PassageBlock passage={g.passage} />
      </div>
      {g.items.map((it) => (
        <QuestionPrint key={it.q.id} it={it} showPassage={false} />
      ))}
      {children}
    </>
  );
}

export function AnswerGrid({ items }: { items: PrintItem[] }) {
  const mcq = items.filter((i) => i.q.answer?.type === "choice");
  const other = items.filter((i) => i.q.answer?.type !== "choice");
  return (
    <div className="space-y-6">
      {mcq.length ? (
        <table className="w-full border-collapse text-center text-[10pt]">
          <tbody>
            {Array.from({ length: Math.ceil(mcq.length / 10) }, (_, r) => {
              const row = mcq.slice(r * 10, r * 10 + 10);
              return (
                <Fragment key={r}>
                  <tr className="bg-slate-100">
                    {row.map((i) => (
                      <th key={i.q.id} className="border border-slate-400 py-1 font-semibold">
                        {i.no}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    {row.map((i) => (
                      <td key={i.q.id} className="border border-slate-400 py-1.5 text-[11pt] font-bold">
                        {i.q.answer?.type === "choice" ? CHOICE_MARKS[i.q.answer.value - 1] : ""}
                      </td>
                    ))}
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      ) : null}
      {other.length ? (
        <div>
          <h2 className="mb-2 text-[11pt] font-bold">서술형·단답형</h2>
          <ol className="space-y-2 text-[10pt]">
            {other.map((i) => (
              <li key={i.q.id} className="break-inside-avoid">
                <b>{i.no}.</b> <span className="font-passage">{answerText(i.q.answer)}</span>
                {i.q.answer?.type === "text" && i.q.answer.values.some((v) => v.length > 1) ? (
                  <span className="text-slate-500"> (인정 답: {i.q.answer.values.map((v) => v.join(", ")).join(" / ")})</span>
                ) : null}
                {i.q.answer?.type === "essay" ? <div className="mt-0.5 text-[9pt] text-slate-600">채점 기준: {i.q.answer.rubric}</div> : null}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}

export function ExplanationPrint({ items }: { items: PrintItem[] }) {
  const seen = new Set<string>();
  return (
    <div className="sheet-cols">
      {items.map((it) => {
        // 공유 지문의 해석은 처음 한 번만
        const pid = it.passage?.id;
        const showPassageText = !pid || !seen.has(pid);
        if (pid) seen.add(pid);
        return (
          <div key={it.q.id} className="q-block text-[9.5pt]">
            <div className="mb-1 font-bold">{it.no}번</div>
            <ExplanationBlock q={it.q} passage={showPassageText ? it.passage : { ...(it.passage as PView), translation: null, vocab: null }} compact={!showPassageText} />
          </div>
        );
      })}
    </div>
  );
}
