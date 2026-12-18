import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { assignmentTargets, assignments, classStudents, classes, submissions, worksheets } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { fmtDate } from "@/lib/dates";
import { studentFor } from "@/server/access";
import { activityCalendar, predictGrade, scoreTrend, topicStats, typeStats } from "@/server/analytics";
import { removeStudentFromAcademy, renameStudent, setStudentDisabled } from "@/server/class-actions";
import { ActivityGrid, RateBars, TrendLine } from "@/components/charts";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/forms";
import { Badge, Card, CardHeader, EmptyState, Input, LinkButton, PageHeader, Stat, pct } from "@/components/ui";
import { ResetPasswordButton } from "../../classes/[id]/student-forms";

export async function generateMetadata({ params }: PageProps<"/t/students/[id]">): Promise<Metadata> {
  const { id } = await params;
  const ctx = await getTeacherContext();
  const s = await studentFor(ctx, id);
  return { title: s?.name ?? "학생" };
}

export default async function StudentPage({ params }: PageProps<"/t/students/[id]">) {
  const { id } = await params;
  const ctx = await getTeacherContext();
  const s = await studentFor(ctx, id);
  if (!s) notFound();

  const [myClasses, types, topics, trend, pred, cal, subs, hw] = await Promise.all([
    db
      .select({ id: classes.id, name: classes.name })
      .from(classStudents)
      .innerJoin(classes, eq(classes.id, classStudents.classId))
      .where(and(eq(classStudents.studentId, s.id), eq(classes.academyId, ctx.academy.id))),
    typeStats(s.id),
    topicStats(s.id),
    scoreTrend(s.id),
    predictGrade(s.id),
    activityCalendar(s.id),
    db
      .select({ sub: submissions, title: sql<string>`coalesce(${assignments.title}, ${worksheets.title})`, kind: worksheets.kind })
      .from(submissions)
      .innerJoin(worksheets, eq(worksheets.id, submissions.worksheetId))
      .leftJoin(assignments, eq(assignments.id, submissions.assignmentId))
      .where(
        and(
          eq(submissions.studentId, s.id),
          sql`${submissions.status} <> 'in_progress'`,
          or(isNull(submissions.assignmentId), eq(assignments.academyId, ctx.academy.id)),
        ),
      )
      .orderBy(desc(submissions.submittedAt))
      .limit(30),
    db
      .select({
        total: sql<number>`count(*)::int`,
        done: sql<number>`count(*) filter (where exists (select 1 from ${submissions} s where s.assignment_id = ${outer(assignments.id)} and s.student_id = ${outer(assignmentTargets.studentId)} and s.status <> 'in_progress'))::int`,
      })
      .from(assignmentTargets)
      .innerJoin(assignments, eq(assignments.id, assignmentTargets.assignmentId))
      .where(and(eq(assignmentTargets.studentId, s.id), eq(assignments.academyId, ctx.academy.id))),
  ]);
  const graded = trend.filter((t) => t.pct != null);
  const avg = graded.length ? graded.reduce((a, b) => a + b.pct, 0) / graded.length : null;
  const solved = types.reduce((a, b) => a + b.total, 0);

  return (
    <div>
      <PageHeader
        back={{ href: myClasses[0] ? `/t/classes/${myClasses[0].id}` : "/t/classes", label: myClasses[0]?.name ?? "반·학생" }}
        title={
          <span className="flex items-center gap-2">
            {s.name}
            {s.disabled ? <Badge tone="red">정지</Badge> : null}
          </span>
        }
        desc={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono">{s.username ?? s.email}</span>
            {myClasses.map((c) => (
              <Link key={c.id} href={`/t/classes/${c.id}`}>
                <Badge tone="blue">{c.name}</Badge>
              </Link>
            ))}
          </span>
        }
        action={
          <>
            <LinkButton href={`/t/clinic?student=${s.id}`} variant="outline">
              🩺 오답 클리닉
            </LinkButton>
            <LinkButton href={`/t/reports/new?student=${s.id}`}>📊 학부모 리포트</LinkButton>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="숙제 완료" value={hw[0]?.total ? `${hw[0].done}/${hw[0].total}` : "-"} sub={hw[0]?.total ? pct((hw[0].done / hw[0].total) * 100) : undefined} />
        <Stat label="평균 점수" value={pct(avg)} sub={`채점된 시험 ${graded.length}개`} />
        <Stat label="연속 학습" value={`${s.streak}일`} sub={`최고 ${s.bestStreak}일 · ${s.points.toLocaleString()}P`} />
        <Stat
          label="예상 등급 (모의고사)"
          value={pred.grade ? `${pred.grade}등급` : "-"}
          sub={pred.grade ? `독해 ${pred.reading}/63점 기준` : `모의고사 유형 ${pred.answered}/${pred.needed}문제 풀면 계산`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="성적 추이" desc="채점이 끝난 숙제·시험의 첫 제출 점수(%)" />
            <div className="px-5 py-4">
              <TrendLine points={trend.map((t) => ({ label: t.at ? fmtDate(t.at).replace(/\(.+\)/, "") : "", title: t.title, pct: t.pct }))} />
            </div>
          </Card>
          <Card>
            <CardHeader title="유형별 정답률" desc={`지금까지 푼 ${solved}문제 기준 · 오른쪽 숫자는 푼 문제 수`} />
            <div className="px-5 py-4">
              <RateBars rows={types.map((t) => ({ key: t.type, ...t }))} />
            </div>
          </Card>
          {topics.grammar.length || topics.units.length ? (
            <Card>
              <CardHeader title="문법·단원별 정답률" desc="정답률이 낮은 순서" />
              <div className="grid gap-6 px-5 py-4 md:grid-cols-2">
                <div>
                  <h3 className="mb-2 text-xs font-bold text-slate-500">문법</h3>
                  <RateBars rows={topics.grammar.slice(0, 10).map((g) => ({ key: g.id, label: g.name, total: g.total, correct: g.correct, rate: g.rate }))} />
                </div>
                <div>
                  <h3 className="mb-2 text-xs font-bold text-slate-500">교과서 단원</h3>
                  <RateBars rows={topics.units.slice(0, 10).map((g) => ({ key: g.id, label: g.name, total: g.total, correct: g.correct, rate: g.rate }))} />
                </div>
              </div>
            </Card>
          ) : null}
          <Card>
            <CardHeader title="풀이 기록" />
            {subs.length === 0 ? (
              <EmptyState icon="🗂️" title="아직 제출한 기록이 없어요" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {subs.map(({ sub, title, kind }) => (
                  <li key={sub.id}>
                    <Link href={`/t/submissions/${sub.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-medium text-slate-900">{title}</span>
                          {sub.retryOfId ? <Badge>다시 풀기</Badge> : null}
                          {kind === "practice" ? <Badge tone="violet">자습</Badge> : null}
                          {sub.status === "submitted" ? <Badge tone="violet">채점 대기</Badge> : null}
                          {sub.late ? <Badge tone="amber">지각</Badge> : null}
                        </div>
                        <div className="text-xs text-slate-500">{fmtDate(sub.submittedAt, true)}</div>
                      </div>
                      <span className="tabular-nums text-sm">
                        <b>{sub.score ?? 0}</b>
                        <span className="text-slate-400">/{sub.maxScore}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 text-[15px] font-bold text-slate-900">최근 4주 학습</h2>
            <ActivityGrid days={cal} />
            <p className="mt-2 text-xs text-slate-500">마지막 학습: {s.lastActiveDate ?? "기록 없음"}</p>
          </Card>
          <Card className="p-5">
            <h2 className="text-[15px] font-bold text-slate-900">계정 관리</h2>
            <ActionForm action={renameStudent} className="mt-3 flex gap-2">
              <input type="hidden" name="studentId" value={s.id} />
              <Input name="name" defaultValue={s.name} maxLength={30} className="h-9" />
              <SubmitButton size="sm" variant="outline" className="h-9">
                이름 저장
              </SubmitButton>
            </ActionForm>
            {s.managed ? (
              <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">비밀번호</span>
                  <ResetPasswordButton studentId={s.id} name={s.name} />
                </div>
                <form action={setStudentDisabled.bind(null, s.id, !s.disabled)} className="flex items-center justify-between">
                  <span className="text-slate-600">로그인</span>
                  <button className="text-xs font-semibold text-slate-500 hover:text-brand-700">{s.disabled ? "다시 허용" : "막기"}</button>
                </form>
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500">직접 가입한 학생이라 비밀번호는 본인이 관리해요.</p>
            )}
            <form action={removeStudentFromAcademy.bind(null, s.id)} className="mt-4 border-t border-slate-100 pt-4">
              <ConfirmButton
                message={`${s.name} 학생을 학원에서 내보낼까요? 선생님이 만든 계정이면 로그인도 막혀요.`}
                className="text-sm font-semibold text-slate-400 hover:text-red-600"
              >
                학원에서 내보내기
              </ConfirmButton>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
