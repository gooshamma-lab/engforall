import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { submissions, worksheets } from "@/db/schema";
import { getStudentContext } from "@/lib/session";
import { fmtDate, kstDate, relativeDue } from "@/lib/dates";
import { myAssignments } from "@/server/student-data";
import { activityCalendar } from "@/server/analytics";
import { joinClassByCode } from "@/server/student-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, CardHeader, EmptyState, Input, LinkButton, cn } from "@/components/ui";

export const metadata: Metadata = { title: "홈" };

export default async function StudentHome() {
  const ctx = await getStudentContext();
  const [list, cal, practice] = await Promise.all([
    myAssignments(ctx.user.id, 50),
    activityCalendar(ctx.user.id, 7),
    db
      .select({ s: submissions, title: worksheets.title })
      .from(submissions)
      .innerJoin(worksheets, eq(worksheets.id, submissions.worksheetId))
      .where(and(eq(submissions.studentId, ctx.user.id), isNull(submissions.assignmentId), ne(submissions.status, "in_progress")))
      .orderBy(desc(submissions.submittedAt))
      .limit(3),
  ]);
  const todo = list
    .filter((a) => (a.state === "todo" || a.state === "doing") && !a.closed)
    .sort((a, b) => (a.dueAt?.getTime() ?? Infinity) - (b.dueAt?.getTime() ?? Infinity));
  const recent = list.filter((a) => a.state === "done" || a.state === "pending").slice(0, 4);
  const doingPractice = await db
    .select({ id: submissions.id, title: worksheets.title })
    .from(submissions)
    .innerJoin(worksheets, eq(worksheets.id, submissions.worksheetId))
    .where(and(eq(submissions.studentId, ctx.user.id), isNull(submissions.assignmentId), eq(submissions.status, "in_progress"), sql`${submissions.startedAt} > now() - interval '7 days'`))
    .orderBy(desc(submissions.startedAt))
    .limit(1);
  const today = kstDate();
  const todaySolved = cal.find((d) => d.date === today)?.solved ?? 0;
  const goal = 20;

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl bg-navy p-5 text-white md:p-7">
        <p className="text-sm text-slate-300">{ctx.academy?.name ?? "개인 학습"}</p>
        <h1 className="mt-1 text-xl font-bold md:text-2xl">{ctx.user.name}, 오늘도 한 걸음 👟</h1>
        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-white/10 p-3">
            <div className="text-xs text-slate-300">연속 학습</div>
            <div className="mt-0.5 text-xl font-bold">🔥 {ctx.user.streak}일</div>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <div className="text-xs text-slate-300">오늘 푼 문제</div>
            <div className="mt-0.5 text-xl font-bold tabular-nums">
              {todaySolved}
              <span className="text-sm font-medium text-slate-300">/{goal}</span>
            </div>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <div className="text-xs text-slate-300">포인트</div>
            <div className="mt-0.5 text-xl font-bold tabular-nums">{ctx.user.points.toLocaleString()}</div>
          </div>
        </div>
        <div className="mt-4 flex gap-1.5">
          {cal.map((d) => (
            <div key={d.date} className="flex-1 text-center">
              <div className={cn("mx-auto h-2 rounded-full", d.solved ? "bg-amber-400" : "bg-white/15")} />
              <div className="mt-1 text-[10px] text-slate-400">{["일", "월", "화", "수", "목", "금", "토"][new Date(d.date + "T00:00:00+09:00").getDay()]}</div>
            </div>
          ))}
        </div>
      </section>

      {ctx.classes.length === 0 ? (
        <Card className="p-5">
          <h2 className="text-[15px] font-bold text-slate-900">학원 반에 들어가기</h2>
          <p className="mt-1 text-sm text-slate-500">선생님께 받은 반 코드를 입력하면 숙제를 받을 수 있어요.</p>
          <ActionForm action={joinClassByCode} className="mt-3 flex gap-2">
            <Input name="code" placeholder="예: HIGH1A" maxLength={12} className="max-w-48 font-mono uppercase" />
            <SubmitButton>들어가기</SubmitButton>
          </ActionForm>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="해야 할 숙제" action={<Link href="/s/assignments" className="text-sm font-medium text-brand-700 hover:underline">전체</Link>} />
        {todo.length === 0 ? (
          <EmptyState icon="🎉" title="밀린 숙제가 없어요" desc={ctx.selfStudyAllowed ? "자습으로 약한 유형을 연습해 볼까요?" : undefined} action={ctx.selfStudyAllowed ? <LinkButton href="/s/practice" variant="soft">자습하러 가기</LinkButton> : undefined} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {todo.map((a) => {
              const due = relativeDue(a.dueAt);
              return (
                <li key={a.id}>
                  <Link href={`/s/assignments/${a.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-semibold text-slate-900">{a.title}</span>
                        {a.state === "doing" ? <Badge tone="blue">푸는 중</Badge> : null}
                      </div>
                      <div className="mt-0.5 text-sm text-slate-500">
                        {a.questionCount}문항{a.timeLimitMin ? ` · ${a.timeLimitMin}분` : ""} ·{" "}
                        <span className={due.tone === "danger" ? "font-semibold text-red-600" : due.tone === "warn" ? "font-semibold text-amber-600" : ""}>
                          {a.dueAt ? `${fmtDate(a.dueAt, true)}까지 (${due.label})` : "마감 없음"}
                        </span>
                      </div>
                    </div>
                    <span className="text-slate-300">›</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {doingPractice[0] ? (
        <Link href={`/solve/${doingPractice[0].id}`} className="flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50 px-5 py-4 text-sm font-semibold text-brand-800 hover:bg-brand-100">
          <span>✏️ 풀던 자습 이어서 풀기 · {doingPractice[0].title}</span>
          <span>›</span>
        </Link>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader title="최근 결과" />
          {recent.length === 0 && practice.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-400">아직 제출한 숙제가 없어요.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.map((a) => (
                <li key={a.id}>
                  <Link href={`/s/results/${a.firstSubmissionId}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{a.title}</span>
                    {a.state === "pending" ? (
                      <Badge tone="violet">채점 중</Badge>
                    ) : (
                      <span className="text-sm tabular-nums">
                        <b>{a.score}</b>
                        <span className="text-slate-400">/{a.maxScore}</span>
                      </span>
                    )}
                  </Link>
                </li>
              ))}
              {practice.map(({ s, title }) => (
                <li key={s.id}>
                  <Link href={`/s/results/${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{title}</span>
                    <span className="text-sm tabular-nums">
                      <b>{s.correctCount}</b>
                      <span className="text-slate-400">/{s.totalCount} 정답</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="text-[15px] font-bold text-slate-900">빠른 연습</h2>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <LinkButton href="/s/wrong" variant="outline">
              📕 오답 다시 풀기
            </LinkButton>
            <LinkButton href="/s/stats" variant="outline">
              📈 약점 확인
            </LinkButton>
            {ctx.selfStudyAllowed ? (
              <>
                <LinkButton href="/s/practice?preset=mock" variant="soft">
                  모의고사 유형
                </LinkButton>
                <LinkButton href="/s/practice?preset=grammar" variant="soft">
                  문법 집중
                </LinkButton>
              </>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
