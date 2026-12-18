import type { Metadata } from "next";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { passages, questionReports, questions, user } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { DIFFICULTY_LABELS, CHOICE_MARKS, typeLabel } from "@/lib/question-types";
import { spOne } from "@/lib/search-params";
import { fmtRelative } from "@/lib/dates";
import { adminApprove, adminApproveAllVerified, adminFixChoiceAnswer, adminReject, hideReportedQuestion, resolveReport } from "@/server/admin-actions";
import { ActionButton } from "@/components/action-button";
import { Badge, Card, EmptyState, PageHeader, Tabs } from "@/components/ui";
import { ExplanationBlock, QuestionBody, answerText } from "@/components/question/question-view";

export const metadata: Metadata = { title: "검수·신고" };

export default async function AdminReviewPage({ searchParams }: PageProps<"/admin/review">) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = spOne(sp, "tab") === "reports" ? "reports" : "pending";
  const [pending, reports] = await Promise.all([
    db
      .select({ q: questions, p: passages })
      .from(questions)
      .leftJoin(passages, eq(passages.id, questions.passageId))
      .where(and(eq(questions.scope, "public"), inArray(questions.status, ["pending", "draft"])))
      .orderBy(desc(questions.createdAt))
      .limit(tab === "pending" ? 60 : 1),
    db
      .select({ r: questionReports, q: questions, p: passages, who: user.name, role: user.role })
      .from(questionReports)
      .innerJoin(questions, eq(questions.id, questionReports.questionId))
      .leftJoin(passages, eq(passages.id, questions.passageId))
      .innerJoin(user, eq(user.id, questionReports.userId))
      .where(eq(questionReports.status, "open"))
      .orderBy(desc(questionReports.createdAt))
      .limit(tab === "reports" ? 60 : 1),
  ]);
  const verified = pending.filter((x) => x.q.aiVerification?.ok).length;

  return (
    <div>
      <PageHeader
        title="검수·신고"
        desc="공용 문제는 운영자가 승인해야 모든 학원에 보여요."
        action={
          tab === "pending" && verified ? (
            <ActionButton action={adminApproveAllVerified} variant="primary" confirmText="AI 검수를 통과한 문제를 모두 공개할까요?">
              검수 통과 모두 공개
            </ActionButton>
          ) : null
        }
      />
      <Tabs
        active={tab}
        items={[
          { key: "pending", href: "/admin/review", label: "공용 문제 검수" },
          { key: "reports", href: "/admin/review?tab=reports", label: "오류 신고" },
        ]}
      />
      {tab === "pending" ? (
        pending.length === 0 ? (
          <Card>
            <EmptyState icon="✅" title="검수할 문제가 없어요" />
          </Card>
        ) : (
          <div className="space-y-5">
            {pending.map(({ q, p }) => {
              const pv = p ? { id: p.id, body: p.body, parts: p.parts, translation: p.translation, vocab: p.vocab } : null;
              const v = q.aiVerification;
              return (
                <Card key={q.id} className="overflow-hidden">
                  <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/60 px-5 py-3">
                    <Badge tone="blue">{typeLabel(q.type)}</Badge>
                    <Badge>{DIFFICULTY_LABELS[q.difficulty]}</Badge>
                    {q.grade ? <Badge>{q.grade}</Badge> : null}
                    <span className="flex-1" />
                    {v ? <Badge tone={v.ok ? "green" : "amber"}>{v.ok ? "✓ AI 검수 통과" : "⚠ 확인 필요"}</Badge> : null}
                  </div>
                  <div className="grid gap-6 p-5 lg:grid-cols-[1fr_340px]">
                    <QuestionBody q={{ id: q.id, type: q.type, format: q.format, content: q.content }} passage={pv} />
                    <div className="space-y-3 text-sm">
                      <div className="rounded-lg bg-brand-50 px-3 py-2">
                        정답 <b>{answerText(q.answer, q.content.choices)}</b>
                      </div>
                      {v && !v.ok ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">{v.solverAnswer ? `AI 풀이: ${v.solverAnswer} · ` : ""}{v.notes}</p> : null}
                      <details>
                        <summary className="cursor-pointer font-semibold text-slate-700">해설·해석</summary>
                        <div className="mt-2">
                          <ExplanationBlock q={{ id: q.id, type: q.type, format: q.format, content: q.content, answer: q.answer, explanation: q.explanation }} passage={pv} compact />
                        </div>
                      </details>
                      {q.answer.type === "choice" ? (
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-xs text-slate-500">정답 바꾸기</span>
                          {CHOICE_MARKS.map((m, i) => (
                            <ActionButton key={m} action={adminFixChoiceAnswer.bind(null, q.id, i + 1)} variant="ghost" size="sm">
                              {m}
                            </ActionButton>
                          ))}
                        </div>
                      ) : null}
                      <div className="flex gap-2">
                        <ActionButton action={adminApprove.bind(null, [q.id])} variant="primary" size="sm">
                          공개
                        </ActionButton>
                        <ActionButton action={adminReject.bind(null, q.id)} variant="ghost" size="sm" confirmText="이 문제를 반려할까요?">
                          반려
                        </ActionButton>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : reports.length === 0 ? (
        <Card>
          <EmptyState icon="🚩" title="열린 신고가 없어요" />
        </Card>
      ) : (
        <div className="space-y-5">
          {reports.map(({ r, q, p, who, role }) => {
            const pv = p ? { id: p.id, body: p.body, parts: p.parts, translation: p.translation, vocab: p.vocab } : null;
            return (
              <Card key={r.id} className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-red-50/40 px-5 py-3 text-sm">
                  <Badge tone="red">{r.reason}</Badge>
                  <span className="font-semibold text-slate-800">{r.detail || "(내용 없음)"}</span>
                  <span className="text-slate-500">
                    — {who} ({role === "student" ? "학생" : "선생님"}) · {fmtRelative(r.createdAt)}
                  </span>
                  <span className="flex-1" />
                  <Badge>{q.scope === "public" ? "공용" : "학원 문제"}</Badge>
                </div>
                <div className="grid gap-6 p-5 lg:grid-cols-[1fr_320px]">
                  <QuestionBody q={{ id: q.id, type: q.type, format: q.format, content: q.content }} passage={pv} />
                  <div className="space-y-3 text-sm">
                    <div className="rounded-lg bg-brand-50 px-3 py-2">
                      정답 <b>{answerText(q.answer, q.content.choices)}</b> · {typeLabel(q.type)}
                    </div>
                    <details>
                      <summary className="cursor-pointer font-semibold text-slate-700">해설</summary>
                      <div className="mt-2">
                        <ExplanationBlock q={{ id: q.id, type: q.type, format: q.format, content: q.content, answer: q.answer, explanation: q.explanation }} passage={pv} compact />
                      </div>
                    </details>
                    {q.answer.type === "choice" ? (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-xs text-slate-500">정답 바꾸기</span>
                        {CHOICE_MARKS.map((m, i) => (
                          <ActionButton key={m} action={adminFixChoiceAnswer.bind(null, q.id, i + 1)} variant="ghost" size="sm">
                            {m}
                          </ActionButton>
                        ))}
                      </div>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <ActionButton action={resolveReport.bind(null, r.id, "resolved")} variant="primary" size="sm">
                        고쳤어요
                      </ActionButton>
                      <ActionButton action={hideReportedQuestion.bind(null, r.id)} variant="outline" size="sm" confirmText="이 문제를 비공개로 돌릴까요?">
                        문제 비공개
                      </ActionButton>
                      <ActionButton action={resolveReport.bind(null, r.id, "dismissed")} variant="ghost" size="sm">
                        문제없음
                      </ActionButton>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
