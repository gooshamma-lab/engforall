import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { generateTwinAction } from "@/server/ai-actions";
import { copyQuestionAction } from "@/server/question-actions";
import { ReportButton } from "./report-button";

const NO_TWIN = new Set(["long_title", "long_vocab", "set_order", "set_reference", "set_content", "vocab_meaning", "vocab_spelling"]);

/** 문제은행 카드의 '더보기' 메뉴 */
export function QuestionMenu({ q, academyId, aiOn }: { q: { id: string; type: string; scope: string; academyId: string | null }; academyId: string; aiOn: boolean }) {
  const mine = q.academyId === academyId;
  return (
    <details className="relative">
      <summary className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 [&::-webkit-details-marker]:hidden" aria-label="더보기">
        ⋯
      </summary>
      <div className="absolute right-0 z-20 mt-1 w-56 space-y-1 rounded-xl border border-slate-200 bg-white p-2 text-sm shadow-lg">
        {aiOn && !NO_TWIN.has(q.type) ? (
          <ActionButton action={generateTwinAction.bind(null, q.id, 2)} variant="ghost" size="sm" className="w-full justify-start">
            ✨ AI 쌍둥이 2문제
          </ActionButton>
        ) : null}
        {mine ? (
          <Link href={`/t/questions/${q.id}/edit`} className="block rounded-lg px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">
            ✏️ 고치기
          </Link>
        ) : q.scope === "public" ? (
          <ActionButton action={copyQuestionAction.bind(null, q.id)} variant="ghost" size="sm" className="w-full justify-start">
            📋 복사해서 고치기
          </ActionButton>
        ) : null}
        <div className="px-3 py-1.5">
          <ReportButton questionId={q.id} />
        </div>
      </div>
    </details>
  );
}
