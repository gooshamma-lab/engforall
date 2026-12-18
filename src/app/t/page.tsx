import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { academyMembers, answers, assignmentTargets, assignments, classes, questions, submissions, user, worksheets } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { addDays, fmtDate, fmtFullDate, kstDate, nowMs } from "@/lib/dates";
import { Alert, Badge, Card, CardHeader, EmptyState, LinkButton, ProgressBar, cn } from "@/components/ui";

export const metadata: Metadata = { title: "오늘" };

export default async function TeacherHome({ searchParams }: PageProps<"/t">) {
  const ctx = await getTeacherContext();
  const sp = await searchParams;
  const aid = ctx.academy.id;
  const today = kstDate();
  const endOfToday = new Date(`${addDays(today, 1)}T00:00:00+09:00`);
  const since24h = new Date(nowMs() - 864e5);

  const [counts, pendingByAssignment, dueToday, recent, inactive, reviewQueue] = await Promise.all([
    db
      .select({
        classes: sql<number>`(select count(*)::int from ${classes} where ${classes.academyId} = ${aid} and not ${classes.archived})`,
        students: sql<number>`(select count(*)::int from ${academyMembers} where ${academyMembers.academyId} = ${aid} and ${academyMembers.role} = 'student')`,
        worksheets: sql<number>`(select count(*)::int from ${worksheets} where ${worksheets.academyId} = ${aid} and ${worksheets.kind} <> 'practice')`,
        assignments: sql<number>`(select count(*)::int from ${assignments} where ${assignments.academyId} = ${aid})`,
      })
      .from(sql`(select 1) as one`),
    db
      .select({ id: assignments.id, title: assignments.title, n: sql<number>`count(*)::int` })
      .from(answers)
      .innerJoin(submissions, eq(submissions.id, answers.submissionId))
      .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
      .where(and(eq(assignments.academyId, aid), eq(submissions.status, "submitted"), isNull(answers.isCorrect)))
      .groupBy(assignments.id, assignments.title)
      .orderBy(desc(sql`count(*)`))
      .limit(5),
    db
      .select({
        a: assignments,
        className: classes.name,
        targets: sql<number>`(select count(*)::int from ${assignmentTargets} where ${assignmentTargets.assignmentId} = ${outer(assignments.id)})`,
        done: sql<number>`(select count(distinct s.student_id)::int from ${submissions} s where s.assignment_id = ${outer(assignments.id)} and s.status <> 'in_progress')`,
      })
      .from(assignments)
      .leftJoin(classes, eq(classes.id, assignments.classId))
      .where(and(eq(assignments.academyId, aid), eq(assignments.status, "active"), gte(assignments.dueAt, new Date()), sql`${assignments.dueAt} < ${endOfToday.toISOString()}`))
      .orderBy(assignments.dueAt),
    db
      .select({ s: submissions, name: user.name, title: assignments.title })
      .from(submissions)
      .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
      .innerJoin(user, eq(user.id, submissions.studentId))
      .where(and(eq(assignments.academyId, aid), gte(submissions.submittedAt, since24h)))
      .orderBy(desc(submissions.submittedAt))
      .limit(8),
    // 3일 이상 학습이 없고, 아직 안 낸 숙제가 있는 학생
    db
      .select({
        id: user.id,
        name: user.name,
        last: user.lastActiveDate,
        missing: sql<number>`(select count(*)::int from ${assignmentTargets} t join ${assignments} a on a.id = t.assignment_id where t.student_id = ${outer(user.id)} and a.academy_id = ${aid} and a.status = 'active' and not exists (select 1 from ${submissions} s where s.assignment_id = a.id and s.student_id = ${outer(user.id)} and s.status <> 'in_progress'))`,
      })
      .from(academyMembers)
      .innerJoin(user, eq(user.id, academyMembers.userId))
      .where(
        and(
          eq(academyMembers.academyId, aid),
          eq(academyMembers.role, "student"),
          sql`(${user.lastActiveDate} is null or ${user.lastActiveDate} < ${addDays(today, -3)})`,
        ),
      )
      .limit(50),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(questions)
      .where(and(eq(questions.academyId, aid), eq(questions.status, "pending"))),
  ]);
  const c = counts[0];
  const risk = inactive.filter((s) => s.missing > 0).sort((a, b) => b.missing - a.missing).slice(0, 6);
  const pendingTotal = pendingByAssignment.reduce((t, x) => t + x.n, 0);
  const setupDone = c.classes > 0 && c.students > 0 && c.worksheets > 0 && c.assignments > 0;

  const todo: { icon: string; title: string; desc: string; href: string; tone: "red" | "amber" | "blue" }[] = [];
  if (pendingTotal) todo.push({ icon: "✍️", title: `서술형 답안 ${pendingTotal}개 확정하기`, desc: pendingByAssignment.map((p) => p.title).join(", "), href: pendingByAssignment.length === 1 ? `/t/assignments/${pendingByAssignment[0].id}/grade` : "/t/assignments?tab=grading", tone: "red" });
  if (reviewQueue[0]?.n) todo.push({ icon: "🔎", title: `AI가 만든 문제 ${reviewQueue[0].n}개 검수하기`, desc: "승인해야 시험지에 쓸 수 있어요.", href: "/t/bank?status=pending", tone: "amber" });
  for (const d of dueToday) if (d.done < d.targets) todo.push({ icon: "⏰", title: `오늘 마감: ${d.a.title}`, desc: `${d.className ?? ""} · ${d.targets - d.done}명 미제출`, href: `/t/assignments/${d.a.id}`, tone: "amber" });

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-medium text-slate-500">{fmtFullDate(new Date())}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">안녕하세요, {ctx.user.name} 선생님 👋</h1>
      </div>

      {sp.welcome ? (
        <Alert tone="green" className="mb-6">
          <b>{ctx.academy.name}</b>을(를) 만들었어요! 아래 순서대로 시작해 보세요.
        </Alert>
      ) : null}

      {!setupDone ? (
        <Card className="mb-6 p-5">
          <h2 className="text-[15px] font-bold text-slate-900">시작하기</h2>
          <ol className="mt-4 grid gap-3 md:grid-cols-4">
            {[
              { done: c.classes > 0, t: "반 만들기", href: "/t/classes" },
              { done: c.students > 0, t: "학생 계정 만들기", href: "/t/classes" },
              { done: c.worksheets > 0, t: "시험지 만들기", href: "/t/worksheets/new" },
              { done: c.assignments > 0, t: "숙제 내기", href: "/t/worksheets?assign=1" },
            ].map((s, i) => (
              <li key={i}>
                <Link
                  href={s.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border p-3 text-sm font-semibold",
                    s.done ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 hover:border-brand-300 hover:bg-brand-50",
                  )}
                >
                  <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs", s.done ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-600")}>
                    {s.done ? "✓" : i + 1}
                  </span>
                  {s.t}
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="오늘 할 일" />
            {todo.length === 0 ? (
              <EmptyState icon="☕" title="밀린 일이 없어요" desc="새 시험지를 만들거나 숙제를 내 보세요." />
            ) : (
              <ul className="divide-y divide-slate-100">
                {todo.map((t, i) => (
                  <li key={i}>
                    <Link href={t.href} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50">
                      <span className="text-xl">{t.icon}</span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900">{t.title}</div>
                        <div className="truncate text-sm text-slate-500">{t.desc}</div>
                      </div>
                      <span className={cn("h-2 w-2 rounded-full", t.tone === "red" ? "bg-red-500" : t.tone === "amber" ? "bg-amber-500" : "bg-brand-500")} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="최근 24시간 제출" action={<Link href="/t/assignments" className="text-sm font-medium text-brand-700 hover:underline">숙제 전체</Link>} />
            {recent.length === 0 ? (
              <EmptyState icon="📭" title="최근 제출이 없어요" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {recent.map(({ s, name, title }) => (
                  <li key={s.id}>
                    <Link href={`/t/submissions/${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-slate-900">{name}</span>
                        <span className="ml-2 text-sm text-slate-500">{title}</span>
                        {s.retryOfId ? <Badge className="ml-2">다시 풀기</Badge> : null}
                      </div>
                      {s.status === "in_progress" ? (
                        <Badge tone="blue">푸는 중</Badge>
                      ) : s.status === "submitted" ? (
                        <Badge tone="violet">채점 대기</Badge>
                      ) : (
                        <span className="tabular-nums text-sm">
                          <b>{s.score}</b>
                          <span className="text-slate-400">/{s.maxScore}</span>
                        </span>
                      )}
                      <span className="w-20 text-right text-xs text-slate-400">{fmtDate(s.submittedAt ?? s.startedAt, true).split(" ").slice(-1)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 text-[15px] font-bold text-slate-900">바로 가기</h2>
            <div className="grid gap-2">
              <LinkButton href="/t/worksheets/new">🧩 시험지 만들기</LinkButton>
              <LinkButton href="/t/worksheets/new?scope=exam" variant="secondary">
                📝 실전 모의고사 만들기
              </LinkButton>
              <LinkButton href="/t/create" variant="soft">
                ✨ AI로 문제 만들기
              </LinkButton>
            </div>
          </Card>

          <Card>
            <CardHeader title="관심이 필요한 학생" desc="3일 이상 학습이 없고 밀린 숙제가 있어요." />
            {risk.length === 0 ? (
              <p className="px-5 py-6 text-center text-sm text-slate-400">모두 잘하고 있어요 👍</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {risk.map((s) => (
                  <li key={s.id}>
                    <Link href={`/t/students/${s.id}`} className="flex items-center justify-between px-5 py-2.5 text-sm hover:bg-slate-50">
                      <span className="font-semibold text-slate-900">{s.name}</span>
                      <span className="text-slate-500">
                        밀린 숙제 <b className="text-red-600">{s.missing}</b> · {s.last ? `${s.last} 이후` : "학습 기록 없음"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {dueToday.length > 0 ? (
            <Card className="p-5">
              <h2 className="mb-3 text-[15px] font-bold text-slate-900">오늘 마감 숙제</h2>
              <ul className="space-y-3">
                {dueToday.map((d) => (
                  <li key={d.a.id}>
                    <Link href={`/t/assignments/${d.a.id}`} className="block text-sm">
                      <div className="flex justify-between">
                        <span className="truncate font-semibold">{d.a.title}</span>
                        <span className="tabular-nums text-slate-500">
                          {d.done}/{d.targets}
                        </span>
                      </div>
                      <ProgressBar value={d.targets ? (d.done / d.targets) * 100 : 0} className="mt-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
