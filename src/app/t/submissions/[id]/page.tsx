import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { answers, assignments, submissions, user } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { fmtDate } from "@/lib/dates";
import { studentFor } from "@/server/access";
import { confirmScoreAction } from "@/server/assignment-actions";
import { groupItems, loadWorksheet } from "@/server/worksheet-data";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, Input, PageHeader, Stat, Textarea, pct } from "@/components/ui";
import { ReviewItem } from "@/components/question/review-item";
import { PassageBlock } from "@/components/question/question-view";

export const metadata: Metadata = { title: "답안 보기" };

export default async function SubmissionPage({ params }: PageProps<"/t/submissions/[id]">) {
  const { id } = await params;
  const ctx = await getTeacherContext();
  const sub = await db.query.submissions.findFirst({ where: eq(submissions.id, id) });
  if (!sub) notFound();
  const student = await studentFor(ctx, sub.studentId);
  if (!student) notFound();
  const asg = sub.assignmentId ? await db.query.assignments.findFirst({ where: eq(assignments.id, sub.assignmentId) }) : null;
  if (asg && asg.academyId !== ctx.academy.id) notFound();
  const sheet = await loadWorksheet(sub.worksheetId);
  if (!sheet) notFound();
  const rows = await db.select().from(answers).where(eq(answers.submissionId, sub.id));
  const byQ = new Map(rows.map((r) => [r.questionId, r]));
  const items = sub.retryOfId ? sheet.items.filter((i) => byQ.has(i.q.id)) : sheet.items;
  const groups = groupItems(items);
  const grader = sub.mode === "teacher" ? await db.query.user.findFirst({ where: eq(user.id, ctx.user.id), columns: { name: true } }) : null;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        back={asg ? { href: `/t/assignments/${asg.id}`, label: asg.title } : { href: `/t/students/${student.id}`, label: student.name }}
        title={`${student.name} · ${asg?.title ?? sheet.ws.title}`}
        desc={
          <span className="flex flex-wrap items-center gap-2">
            <span>{fmtDate(sub.submittedAt, true)} 제출</span>
            {sub.retryOfId ? <Badge>오답 다시 풀기</Badge> : <Badge tone="blue">{sub.attemptNo}회차</Badge>}
            {sub.late ? <Badge tone="amber">지각</Badge> : null}
            {sub.mode === "teacher" ? <Badge>종이 답안 · {grader?.name} 입력</Badge> : sub.mode === "paper" ? <Badge>종이 풀이</Badge> : null}
          </span>
        }
      />
      <div className="mb-6 grid grid-cols-3 gap-3">
        <Stat label="점수" value={`${sub.score ?? 0}/${sub.maxScore ?? 0}`} sub={pct(((sub.score ?? 0) / (sub.maxScore || 1)) * 100)} />
        <Stat label="맞힌 문제" value={`${sub.correctCount ?? 0}/${sub.totalCount ?? 0}`} />
        <Stat label="채점 대기" value={sub.pendingCount} tone={sub.pendingCount ? "bad" : "default"} />
      </div>
      <div className="space-y-6">
        {groups.map((g, gi) => (
          <Card key={gi} className="p-5 md:p-6">
            {g.shared ? (
              <div className="mb-5 rounded-lg bg-slate-50 p-4">
                <PassageBlock passage={g.passage} />
              </div>
            ) : null}
            <div className="space-y-8">
              {g.items.map((it) => {
                const a = byQ.get(it.q.id);
                return (
                  <ReviewItem
                    key={it.itemId}
                    no={it.no}
                    q={it.q}
                    passage={it.passage}
                    showPassage={!g.shared}
                    a={a ?? { response: null, isCorrect: false, score: 0, maxScore: it.points }}
                    slot={
                      a && it.q.format === "essay" ? (
                        <ActionForm action={confirmScoreAction} className="mt-3 flex flex-wrap items-start gap-2 rounded-lg border border-slate-200 p-3">
                          <input type="hidden" name="answerId" value={a.id} />
                          <span className="pt-2 text-sm font-semibold text-slate-700">{a.confirmed ? "점수 수정" : "점수 확정"}</span>
                          <Input name="score" type="number" step={0.5} min={0} max={a.maxScore} defaultValue={a.score ?? a.aiScore ?? ""} required className="h-9 w-20 text-right" />
                          <Textarea name="feedback" rows={1} defaultValue={a.aiFeedback ?? ""} placeholder="피드백" className="min-h-9 flex-1 py-1.5 text-sm" />
                          <SubmitButton size="sm" className="h-9">
                            저장
                          </SubmitButton>
                        </ActionForm>
                      ) : null
                    }
                  />
                );
              })}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
