import type { ReactNode } from "react";
import { Badge } from "@/components/ui";
import { DIFFICULTY_LABELS, TYPE_MAP } from "@/lib/question-types";
import { stripMarkup } from "@/lib/markup";
import { ExplanationBlock, QuestionBody, type PView, type QView } from "./question-view";

export function DifficultyBadge({ d }: { d: number }) {
  const tone = d >= 5 ? "red" : d >= 4 ? "amber" : d <= 2 ? "green" : "blue";
  return <Badge tone={tone}>{DIFFICULTY_LABELS[d] ?? d}</Badge>;
}

export function sourceLabel(q: { scope: string; status: string; source?: string }) {
  if (q.status === "pending") return <Badge tone="amber">검수 대기</Badge>;
  if (q.status === "draft") return <Badge tone="gray">임시</Badge>;
  if (q.scope === "public") return <Badge tone="navy">공용</Badge>;
  return <Badge tone="violet">우리 학원</Badge>;
}

export function QuestionCard({
  no,
  q,
  passage,
  meta,
  actions,
  defaultOpen,
  showPassage = true,
}: {
  no?: number | string;
  q: QView & { difficulty: number; grade?: string | null; scope: string; status: string; attempts?: number; corrects?: number };
  passage?: PView | null;
  meta?: ReactNode;
  actions?: ReactNode;
  defaultOpen?: boolean;
  showPassage?: boolean;
}) {
  const def = TYPE_MAP[q.type];
  const preview = stripMarkup(q.content.passage ?? passage?.body ?? passage?.parts?.[0]?.text ?? q.content.given?.text ?? q.content.choices?.[0] ?? "");
  const rate = q.attempts && q.attempts >= 5 ? Math.round(((q.corrects ?? 0) / q.attempts) * 100) : null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-card">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 px-4 py-2.5">
        {no !== undefined ? <span className="mr-1 text-sm font-bold text-slate-900">{no}</span> : null}
        <Badge tone="blue">
          {def?.mockNo ? `${def.mockNo}번 ` : ""}
          {def?.label ?? q.type}
        </Badge>
        <DifficultyBadge d={q.difficulty} />
        {q.grade ? <Badge>{q.grade}</Badge> : null}
        {sourceLabel(q)}
        {rate !== null ? <span className="text-xs text-slate-500">정답률 {rate}%</span> : null}
        {meta}
        <div className="ml-auto flex items-center gap-1">{actions}</div>
      </div>
      <details className="group" open={defaultOpen}>
        <summary className="cursor-pointer list-none px-4 py-3 [&::-webkit-details-marker]:hidden">
          <div className="text-[14.5px] font-semibold text-slate-900">{q.content.instruction}</div>
          <p className="mt-1 line-clamp-2 text-sm text-slate-500 group-open:hidden">{preview}</p>
          <span className="mt-1 inline-block text-xs font-semibold text-brand-600 group-open:hidden">펼쳐 보기 ▾</span>
        </summary>
        <div className="space-y-4 px-4 pb-4">
          <QuestionBody q={q} passage={passage} showPassage={showPassage} />
          <div className="rounded-lg bg-slate-50 p-3">
            <ExplanationBlock q={q} passage={passage} />
          </div>
        </div>
      </details>
    </div>
  );
}
