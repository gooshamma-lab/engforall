import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { answers, questions, submissions, user, worksheetItems } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { typeLabel } from "@/lib/question-types";
import { aiAvailable } from "@/server/ai/provider";
import { assignmentFor } from "@/server/access";
import { confirmAllAiScores, confirmScoreAction, runAiGrading } from "@/server/assignment-actions";
import { ActionButton } from "@/components/action-button";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Alert, Badge, Card, EmptyState, Input, LinkButton, PageHeader, Textarea } from "@/components/ui";
import { InlineMarkup } from "@/components/question/markup";
import { QuestionBody } from "@/components/question/question-view";

export const metadata: Metadata = { title: "서술형 채점" };

export default async function GradePage({ params }: PageProps<"/t/assignments/[id]/grade">) {
  const { id } = await params;
  const ctx = await getTeacherContext();
  const a = await assignmentFor(ctx, id);
  if (!a) notFound();

  const rows = await db
    .select({ an: answers, q: questions, name: user.name, order: worksheetItems.order })
    .from(answers)
    .innerJoin(submissions, eq(submissions.id, answers.submissionId))
    .innerJoin(questions, eq(questions.id, answers.questionId))
    .innerJoin(user, eq(user.id, submissions.studentId))
    .innerJoin(worksheetItems, and(eq(worksheetItems.worksheetId, submissions.worksheetId), eq(worksheetItems.questionId, answers.questionId)))
    .where(and(eq(submissions.assignmentId, a.id), eq(submissions.status, "submitted"), isNull(answers.isCorrect)))
    .orderBy(asc(worksheetItems.order), asc(user.name));

  const groups = new Map<string, typeof rows>();
  for (const r of rows) groups.set(r.q.id, [...(groups.get(r.q.id) ?? []), r]);
  const noAi = rows.filter((r) => r.an.aiScore == null).length;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        back={{ href: `/t/assignments/${a.id}`, label: a.title }}
        title="서술형 채점"
        desc={`확정 대기 ${rows.length}개 · AI가 매긴 점수를 확인하고 필요하면 고쳐서 확정하세요.`}
        action={
          rows.length ? (
            <>
              {noAi > 0 ? <ActionButton action={runAiGrading.bind(null, a.id)}>🤖 AI 채점 실행 ({noAi})</ActionButton> : null}
              <ActionButton action={confirmAllAiScores.bind(null, a.id)} variant="primary" confirmText="AI 점수를 그대로 모두 확정할까요?">
                AI 점수 모두 확정
              </ActionButton>
            </>
          ) : null
        }
      />
      {!aiAvailable() ? (
        <Alert tone="amber" className="mb-6">
          AI 키(GEMINI_API_KEY)가 설정되지 않아 핵심 표현 일치 정도로만 점수를 추정했어요. 꼭 직접 확인해 주세요.
        </Alert>
      ) : null}

      {rows.length === 0 ? (
        <Card>
          <EmptyState icon="🎉" title="채점할 답안이 없어요" action={<LinkButton href={`/t/assignments/${a.id}`}>숙제로 돌아가기</LinkButton>} />
        </Card>
      ) : (
        <div className="space-y-8">
          {[...groups.values()].map((list) => {
            const q = list[0].q;
            const ans = q.answer.type === "essay" ? q.answer : null;
            return (
              <section key={q.id}>
                <Card className="mb-3 p-5">
                  <div className="mb-1 flex items-center gap-2 text-xs text-slate-500">
                    <Badge tone="violet">{typeLabel(q.type)}</Badge>
                    <span>{list[0].order + 1}번 · {list.length}명</span>
                  </div>
                  <p className="font-semibold text-slate-900">
                    <InlineMarkup text={q.content.instruction} />
                  </p>
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer text-slate-500">문제 전체 보기</summary>
                    <div className="mt-2">
                      <QuestionBody q={{ id: q.id, type: q.type, format: q.format, content: q.content }} />
                    </div>
                  </details>
                  {ans ? (
                    <div className="mt-3 space-y-1 rounded-lg bg-emerald-50 px-4 py-3 text-sm">
                      <div>
                        <b className="text-emerald-800">모범 답안</b> <span className="font-passage">{ans.model}</span>
                      </div>
                      <div className="text-slate-600">
                        <b>채점 기준</b> {ans.rubric}
                      </div>
                    </div>
                  ) : null}
                </Card>
                <div className="space-y-3">
                  {list.map(({ an, name }) => (
                    <Card key={an.id} className="p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <b className="text-slate-900">{name}</b>
                        {an.aiScore != null ? (
                          <Badge tone="violet">
                            {an.gradedBy === "ai" ? "AI" : "자동 추정"} {an.aiScore}/{an.maxScore}점
                          </Badge>
                        ) : (
                          <Badge>AI 채점 전</Badge>
                        )}
                      </div>
                      <p className="font-passage whitespace-pre-line rounded-lg bg-slate-50 px-3 py-2 text-[15px]">
                        {an.response?.essay?.trim() || <span className="text-slate-400">(빈 답안)</span>}
                      </p>
                      <ActionForm action={confirmScoreAction} className="mt-3 flex flex-wrap items-start gap-2">
                        <input type="hidden" name="answerId" value={an.id} />
                        <div className="flex items-center gap-1">
                          <Input
                            name="score"
                            type="number"
                            step={0.5}
                            min={0}
                            max={an.maxScore}
                            defaultValue={an.aiScore ?? ""}
                            required
                            className="h-9 w-20 text-right"
                          />
                          <span className="text-sm text-slate-500">/ {an.maxScore}</span>
                        </div>
                        <Textarea name="feedback" rows={1} defaultValue={an.aiFeedback ?? ""} placeholder="학생에게 보여줄 피드백 (선택)" className="min-h-9 flex-1 py-1.5 text-sm" />
                        <SubmitButton size="sm" className="h-9">
                          확정
                        </SubmitButton>
                      </ActionForm>
                    </Card>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
