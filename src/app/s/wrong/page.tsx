import type { Metadata } from "next";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { questions } from "@/db/schema";
import { getStudentContext } from "@/lib/session";
import { QUESTION_TYPES, typeLabel } from "@/lib/question-types";
import { spOne } from "@/lib/search-params";
import { wrongQuestionIds } from "@/server/analytics";
import { loadQuestionsByIds } from "@/server/worksheet-data";
import { practiceWrong } from "@/server/student-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Card, EmptyState, LinkButton, Tabs } from "@/components/ui";
import { ExplanationBlock, QuestionBody } from "@/components/question/question-view";
import { InlineMarkup } from "@/components/question/markup";

export const metadata: Metadata = { title: "오답노트" };

export default async function WrongNotePage({ searchParams }: PageProps<"/s/wrong">) {
  const ctx = await getStudentContext();
  const sp = await searchParams;
  const type = spOne(sp, "type") ?? "";
  const ids = await wrongQuestionIds(ctx.user.id, { limit: 300 });
  const meta = ids.length ? await db.select({ id: questions.id, type: questions.type }).from(questions).where(inArray(questions.id, ids)) : [];
  const counts = new Map<string, number>();
  for (const m of meta) counts.set(m.type, (counts.get(m.type) ?? 0) + 1);
  const order = new Map(QUESTION_TYPES.map((t, i) => [t.code, i]));
  const typesSorted = [...counts.keys()].sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99));
  const shownIds = (type ? meta.filter((m) => m.type === type).map((m) => m.id) : ids).slice(0, 30);
  const shown = await loadQuestionsByIds(shownIds);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 md:text-2xl">오답노트</h1>
          <p className="mt-1 text-sm text-slate-500">틀린 문제 {ids.length}개 · 다시 맞히면 오답노트에서 빠져요.</p>
        </div>
        {ids.length ? (
          <div className="flex gap-2">
            <LinkButton href={`/print/wrong${type ? `?type=${type}` : ""}`} target="_blank" variant="outline">
              🖨️ PDF
            </LinkButton>
            <ActionForm action={practiceWrong}>
              <input type="hidden" name="type" value={type} />
              <SubmitButton>🔁 다시 풀기</SubmitButton>
            </ActionForm>
          </div>
        ) : null}
      </div>

      {ids.length === 0 ? (
        <Card>
          <EmptyState icon="🌟" title="틀린 문제가 없어요" desc="숙제나 자습에서 틀린 문제가 여기에 모여요." />
        </Card>
      ) : (
        <>
          <Tabs
            active={type || "all"}
            items={[
              { key: "all", label: `전체 ${ids.length}`, href: "/s/wrong" },
              ...typesSorted.map((t) => ({ key: t, label: `${typeLabel(t)} ${counts.get(t)}`, href: `/s/wrong?type=${t}` })),
            ]}
          />
          <div className="space-y-4">
            {shown.map((it, i) => (
              <Card key={it.q.id} className="p-5">
                <div className="mb-2 text-xs font-semibold text-brand-700">{typeLabel(it.q.type)}</div>
                <p className="mb-3 font-semibold text-slate-900">
                  {i + 1}. <InlineMarkup text={it.q.content.instruction} />
                </p>
                <QuestionBody q={it.q} passage={it.p} />
                <details className="mt-3 rounded-lg border border-slate-200">
                  <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold text-slate-700">정답·해설</summary>
                  <div className="border-t border-slate-100 px-4 py-3">
                    <ExplanationBlock q={it.q} passage={it.p} />
                  </div>
                </details>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
