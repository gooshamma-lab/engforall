import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { assignmentTargets, assignments, classes, submissions, worksheets } from "@/db/schema";
import { getStudentContext } from "@/lib/session";
import { fmtDate, relativeDue, nowMs } from "@/lib/dates";
import { startAssignment } from "@/server/student-actions";
import { SubmitButton } from "@/components/forms";
import { Alert, Badge, Card, LinkButton } from "@/components/ui";

export const metadata: Metadata = { title: "숙제" };

export default async function AssignmentStart({ params }: PageProps<"/s/assignments/[id]">) {
  const { id } = await params;
  const ctx = await getStudentContext();
  const target = await db.query.assignmentTargets.findFirst({ where: and(eq(assignmentTargets.assignmentId, id), eq(assignmentTargets.studentId, ctx.user.id)) });
  if (!target) notFound();
  const a = await db.query.assignments.findFirst({ where: eq(assignments.id, id) });
  if (!a) notFound();
  const ws = await db.query.worksheets.findFirst({ where: eq(worksheets.id, a.worksheetId) });
  const cls = a.classId ? await db.query.classes.findFirst({ where: eq(classes.id, a.classId) }) : null;
  const subs = await db
    .select()
    .from(submissions)
    .where(and(eq(submissions.assignmentId, a.id), eq(submissions.studentId, ctx.user.id)))
    .orderBy(asc(submissions.attemptNo));
  const first = subs.find((s) => !s.retryOfId && s.status !== "in_progress");
  const doing = subs.find((s) => !s.retryOfId && s.status === "in_progress");
  const due = relativeDue(a.dueAt);
  const closed = a.status === "closed";
  const overdue = !!a.dueAt && a.dueAt.getTime() < nowMs();

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/s/assignments" className="mb-3 inline-block text-sm font-medium text-slate-500">
        ← 숙제
      </Link>
      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-2">
          {cls ? <Badge tone="blue">{cls.name}</Badge> : null}
          {a.kind === "mock" ? <Badge tone="navy">실전 모의고사</Badge> : null}
        </div>
        <h1 className="mt-2 text-xl font-bold text-slate-900">{a.title}</h1>
        <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">문항</dt>
            <dd className="mt-0.5 font-bold text-slate-900">
              {ws?.questionCount}문항 · {ws?.totalPoints}점
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">제한 시간</dt>
            <dd className="mt-0.5 font-bold text-slate-900">{a.timeLimitMin ? `${a.timeLimitMin}분` : "없음"}</dd>
          </div>
          <div className="col-span-2 rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">마감</dt>
            <dd className={due.tone === "danger" ? "mt-0.5 font-bold text-red-600" : due.tone === "warn" ? "mt-0.5 font-bold text-amber-700" : "mt-0.5 font-bold text-slate-900"}>
              {closed ? "선생님이 마감했어요" : a.dueAt ? `${fmtDate(a.dueAt, true)} (${due.label})` : "마감 없음"}
            </dd>
          </div>
        </dl>

        {first ? (
          <div className="mt-6 space-y-2">
            <Alert tone="green">
              {fmtDate(first.submittedAt, true)}에 제출했어요.{" "}
              {first.status === "graded" ? (
                <b>
                  {first.score}/{first.maxScore}점
                </b>
              ) : (
                "서술형은 선생님이 채점하고 있어요."
              )}
            </Alert>
            <LinkButton href={`/s/results/${first.id}`} size="lg" className="w-full">
              결과·해설 보기
            </LinkButton>
          </div>
        ) : closed ? (
          <Alert tone="amber" className="mt-6">
            숙제가 마감되어 더 이상 제출할 수 없어요.
          </Alert>
        ) : (
          <div className="mt-6 space-y-2">
            {overdue ? <Alert tone="amber">마감이 지났지만 아직 낼 수 있어요. 늦게 낸 것으로 기록돼요.</Alert> : null}
            {a.timeLimitMin && !doing ? <p className="text-sm text-slate-500">⏱️ 시작하면 {a.timeLimitMin}분 타이머가 돌아가고, 시간이 끝나면 자동으로 제출돼요.</p> : null}
            {a.mode !== "paper" ? (
              <form action={startAssignment.bind(null, a.id, "online")}>
                <SubmitButton size="lg" className="w-full">
                  {doing ? "이어서 풀기" : "📱 화면으로 풀기"}
                </SubmitButton>
              </form>
            ) : null}
            {a.mode !== "online" ? (
              <form action={startAssignment.bind(null, a.id, "paper")}>
                <SubmitButton size="lg" variant={a.mode === "paper" ? "primary" : "outline"} className="w-full">
                  📝 종이에 푼 답 입력하기
                </SubmitButton>
              </form>
            ) : null}
          </div>
        )}
      </Card>
    </div>
  );
}
