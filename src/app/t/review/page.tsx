import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { passages, questions } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { DIFFICULTY_LABELS, TYPE_MAP } from "@/lib/question-types";
import { approveAllVerified, approveQuestions, generateTwinAction, rejectQuestion } from "@/server/ai-actions";
import { ActionButton } from "@/components/action-button";
import { Alert, Badge, Card, EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { ExplanationBlock, QuestionBody, answerText } from "@/components/question/question-view";
import { CreateTabs } from "../create/tabs";

// AI 생성·검수는 1~3분 걸릴 수 있다
export const maxDuration = 300;
export const metadata: Metadata = { title: "승인 대기 문제" };

export default async function ReviewPage({ searchParams }: PageProps<"/t/review">) {
  const ctx = await getTeacherContext();
  const sp = await searchParams;
  const rows = await db
    .select({ q: questions, p: passages })
    .from(questions)
    .leftJoin(passages, eq(passages.id, questions.passageId))
    .where(and(eq(questions.academyId, ctx.academy.id), inArray(questions.status, ["pending", "draft"])))
    .orderBy(desc(questions.createdAt))
    .limit(100);
  const verified = rows.filter((r) => r.q.aiVerification?.ok).length;

  return (
    <div>
      <PageHeader
        title="문제 만들기"
        desc="AI가 만든 문제를 확인하고 승인해 주세요. 승인한 문제만 학생에게 나가요."
        action={
          verified ? (
            <ActionButton action={approveAllVerified} variant="primary" confirmText={`AI 검수를 통과한 ${verified}문제를 모두 승인할까요?`}>
              검수 통과 {verified}문제 모두 승인
            </ActionButton>
          ) : null
        }
      />
      <CreateTabs active="review" />
      {sp.made ? (
        <Alert tone="green" className="mb-6">
          {String(sp.made)}문제를 만들었어요. 아래에서 확인해 주세요.
        </Alert>
      ) : null}
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon="🔎" title="승인을 기다리는 문제가 없어요" action={<LinkButton href="/t/create">AI로 문제 만들기</LinkButton>} />
        </Card>
      ) : (
        <div className="space-y-6">
          {rows.map(({ q, p }) => {
            const v = q.aiVerification;
            const def = TYPE_MAP[q.type];
            const pv = p ? { id: p.id, body: p.body, parts: p.parts, translation: p.translation, vocab: p.vocab } : null;
            return (
              <Card key={q.id} className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/60 px-5 py-3">
                  <Badge tone="blue">{def?.label ?? q.type}</Badge>
                  <Badge>{DIFFICULTY_LABELS[q.difficulty]}</Badge>
                  {q.grade ? <Badge>{q.grade}</Badge> : null}
                  {q.twinOfId ? <Badge tone="gray">쌍둥이</Badge> : null}
                  <span className="flex-1" />
                  {v ? (
                    <Badge tone={v.ok ? "green" : "amber"} title={v.notes}>
                      {v.ok ? "✓ AI 검수 통과" : "⚠ 확인 필요"}
                    </Badge>
                  ) : (
                    <Badge>직접 등록</Badge>
                  )}
                </div>
                <div className="grid gap-6 p-5 lg:grid-cols-[1fr_340px]">
                  <div className="min-w-0">
                    <QuestionBody q={{ id: q.id, type: q.type, format: q.format, content: q.content }} passage={pv} />
                  </div>
                  <div className="space-y-3 text-sm">
                    <div className="rounded-lg bg-brand-50 px-3 py-2">
                      <span className="font-semibold text-brand-800">정답</span> <span className="text-slate-900">{answerText(q.answer, q.content.choices)}</span>
                    </div>
                    {v && !v.ok ? (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
                        {v.solverAnswer ? <p>AI가 푼 답: {v.solverAnswer}</p> : null}
                        <p>{v.notes}</p>
                      </div>
                    ) : null}
                    <details>
                      <summary className="cursor-pointer font-semibold text-slate-700">해설·해석·어휘</summary>
                      <div className="mt-2">
                        <ExplanationBlock q={{ id: q.id, type: q.type, format: q.format, content: q.content, answer: q.answer, explanation: q.explanation }} passage={pv} compact />
                      </div>
                    </details>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <ActionButton action={approveQuestions.bind(null, [q.id])} variant="primary" size="sm">
                        승인
                      </ActionButton>
                      <LinkButton href={`/t/questions/${q.id}/edit`} variant="outline" size="sm">
                        고치기
                      </LinkButton>
                      <ActionButton action={rejectQuestion.bind(null, q.id)} variant="ghost" size="sm" confirmText="이 문제를 지울까요?">
                        삭제
                      </ActionButton>
                      <ActionButton action={generateTwinAction.bind(null, q.id, 1)} variant="ghost" size="sm">
                        비슷한 문제 더
                      </ActionButton>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
          <p className="text-center text-sm text-slate-500">
            승인한 문제는 <Link href="/t/bank?source=academy" className="font-semibold text-brand-700">문제은행 › 우리 학원 문제</Link>에서 볼 수 있어요.
          </p>
        </div>
      )}
    </div>
  );
}
