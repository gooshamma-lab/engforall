import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, notInArray, sql } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { academyMembers, assignmentTargets, assignments, classStudents, submissions, user, worksheets } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { GRADES } from "@/lib/types";
import { APP } from "@/lib/config";
import { fmtDate, relativeDue } from "@/lib/dates";
import { classFor } from "@/server/access";
import { addExistingStudent, archiveClass, regenerateClassCode, removeFromClass, updateClass } from "@/server/class-actions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/forms";
import { Alert, Badge, Card, CardHeader, EmptyState, Input, LinkButton, PageHeader, ProgressBar, Select, pct } from "@/components/ui";
import { AddStudentsForm, ResetPasswordButton } from "./student-forms";

export async function generateMetadata({ params }: PageProps<"/t/classes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const ctx = await getTeacherContext();
  const c = await classFor(ctx, id);
  return { title: c?.name ?? "반" };
}

export default async function ClassPage({ params, searchParams }: PageProps<"/t/classes/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const ctx = await getTeacherContext();
  const c = await classFor(ctx, id);
  if (!c) notFound();

  // 학생별 숙제 완료율·평균 점수 (이 반에 낸 숙제 기준, 첫 응시)
  const students = await db
    .select({
      id: user.id,
      name: user.name,
      username: user.username,
      email: user.email,
      managed: user.managed,
      lastActiveDate: user.lastActiveDate,
      streak: user.streak,
      assigned: sql<number>`(select count(*)::int from ${assignmentTargets} at join ${assignments} a on a.id = at.assignment_id where at.student_id = ${outer(user.id)} and a.class_id = ${c.id})`,
      done: sql<number>`(select count(distinct s.assignment_id)::int from ${submissions} s join ${assignments} a on a.id = s.assignment_id where s.student_id = ${outer(user.id)} and a.class_id = ${c.id} and s.status <> 'in_progress')`,
      avg: sql<number | null>`(select avg(s.score / nullif(s.max_score, 0)) * 100 from ${submissions} s join ${assignments} a on a.id = s.assignment_id where s.student_id = ${outer(user.id)} and a.class_id = ${c.id} and s.status = 'graded' and s.attempt_no = 1)`,
    })
    .from(classStudents)
    .innerJoin(user, eq(user.id, classStudents.studentId))
    .where(eq(classStudents.classId, c.id))
    .orderBy(asc(user.name));

  const others = await db
    .select({ id: user.id, name: user.name, username: user.username })
    .from(academyMembers)
    .innerJoin(user, eq(user.id, academyMembers.userId))
    .where(
      and(
        eq(academyMembers.academyId, ctx.academy.id),
        eq(academyMembers.role, "student"),
        students.length ? notInArray(user.id, students.map((s) => s.id)) : undefined,
      ),
    )
    .orderBy(asc(user.name))
    .limit(300);

  const classAssignments = await db
    .select({
      a: assignments,
      questionCount: worksheets.questionCount,
      targets: sql<number>`(select count(*)::int from ${assignmentTargets} where ${assignmentTargets.assignmentId} = ${outer(assignments.id)})`,
      done: sql<number>`(select count(distinct ${submissions.studentId})::int from ${submissions} where ${submissions.assignmentId} = ${outer(assignments.id)} and ${submissions.status} <> 'in_progress')`,
    })
    .from(assignments)
    .innerJoin(worksheets, eq(worksheets.id, assignments.worksheetId))
    .where(eq(assignments.classId, c.id))
    .orderBy(desc(assignments.createdAt))
    .limit(30);

  const loginUrl = `${APP.url.replace(/^https?:\/\//, "")}/login`;

  return (
    <div>
      <PageHeader
        back={{ href: "/t/classes", label: "반·학생" }}
        title={
          <span className="flex items-center gap-2">
            {c.name}
            {c.grade ? <Badge tone="blue">{c.grade}</Badge> : null}
            {c.archived ? <Badge tone="gray">보관됨</Badge> : null}
          </span>
        }
        desc={`학생 ${students.length}명`}
        action={
          <>
            <LinkButton href={`/t/reports?class=${c.id}`} variant="outline">
              📊 반 분석
            </LinkButton>
            <LinkButton href={`/t/worksheets?assign=${c.id}`}>📤 숙제 내기</LinkButton>
          </>
        }
      />

      {sp.new ? (
        <Alert tone="green" className="mb-6">
          반을 만들었어요! 아래에서 학생 계정을 만들거나, 학생에게 반 코드 <b className="font-mono">{c.joinCode}</b>를 알려 주세요.
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="학생" desc="숙제 완료율과 평균 점수는 이 반에 낸 숙제 기준이에요." />
            {students.length === 0 ? (
              <EmptyState icon="🧑‍🎓" title="아직 학생이 없어요" desc="아래에서 학생 계정을 만들어 주세요." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5">이름</th>
                      <th className="px-3 py-2.5">아이디</th>
                      <th className="px-3 py-2.5">숙제 완료</th>
                      <th className="px-3 py-2.5">평균</th>
                      <th className="px-3 py-2.5">최근 학습</th>
                      <th className="px-3 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((s) => {
                      const rate = s.assigned ? (s.done / s.assigned) * 100 : null;
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-2.5">
                            <Link href={`/t/students/${s.id}`} className="font-semibold text-slate-900 hover:text-brand-700">
                              {s.name}
                            </Link>
                            {s.streak >= 3 ? <span className="ml-1.5 text-xs text-amber-600">🔥{s.streak}</span> : null}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{s.username ?? s.email}</td>
                          <td className="px-3 py-2.5">
                            {rate === null ? (
                              <span className="text-slate-400">-</span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <ProgressBar value={rate} className="w-16" tone={rate >= 80 ? "green" : rate >= 50 ? "amber" : "red"} />
                                <span className="tabular-nums text-xs text-slate-600">
                                  {s.done}/{s.assigned}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 tabular-nums">{pct(s.avg)}</td>
                          <td className="px-3 py-2.5 text-slate-500">{s.lastActiveDate ?? "-"}</td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="flex items-center justify-end gap-3">
                              {s.managed ? <ResetPasswordButton studentId={s.id} name={s.name} /> : null}
                              <form action={removeFromClass.bind(null, c.id, s.id)}>
                                <ConfirmButton
                                  message={`${s.name} 학생을 이 반에서 뺄까요? (계정과 기록은 유지돼요)`}
                                  className="text-xs font-semibold text-slate-400 hover:text-red-600"
                                >
                                  빼기
                                </ConfirmButton>
                              </form>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="학생 계정 만들기" desc="이메일 없이 아이디·비밀번호로 로그인하는 계정을 만들어요." />
            <div className="p-5">
              <AddStudentsForm classId={c.id} prefix={ctx.academy.studentPrefix} academyName={ctx.academy.name} loginUrl={loginUrl} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="이 반의 숙제"
              action={
                <Link href={`/t/assignments?class=${c.id}`} className="text-sm font-medium text-brand-700 hover:underline">
                  전체 보기
                </Link>
              }
            />
            {classAssignments.length === 0 ? (
              <EmptyState icon="📤" title="아직 낸 숙제가 없어요" action={<LinkButton href={`/t/worksheets?assign=${c.id}`}>숙제 내기</LinkButton>} />
            ) : (
              <ul className="divide-y divide-slate-100">
                {classAssignments.map(({ a, questionCount, targets, done }) => {
                  const due = relativeDue(a.dueAt);
                  return (
                    <li key={a.id}>
                      <Link href={`/t/assignments/${a.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50">
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-slate-900">{a.title}</div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {questionCount}문항 · {fmtDate(a.createdAt)} 출제
                            {a.dueAt ? (
                              <span className={due.tone === "danger" ? " text-red-600" : due.tone === "warn" ? " text-amber-600" : ""}> · {due.label}</span>
                            ) : null}
                          </div>
                        </div>
                        <div className="w-28">
                          <ProgressBar value={targets ? (done / targets) * 100 : 0} />
                          <div className="mt-1 text-right text-xs tabular-nums text-slate-500">
                            {done}/{targets} 제출
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="text-[15px] font-bold text-slate-900">반 코드</h2>
            <p className="mt-1 text-sm text-slate-500">직접 가입한 학생이 이 코드를 입력하면 반에 들어와요.</p>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <span className="font-mono text-2xl font-bold tracking-[0.2em] text-navy">{c.joinCode ?? "-"}</span>
              <form action={regenerateClassCode.bind(null, c.id)}>
                <ConfirmButton message="새 코드를 만들면 이전 코드는 더 이상 쓸 수 없어요. 계속할까요?" className="text-xs font-semibold text-slate-500 hover:text-brand-700">
                  새로 만들기
                </ConfirmButton>
              </form>
            </div>
          </Card>

          {others.length > 0 ? (
            <Card className="p-5">
              <h2 className="text-[15px] font-bold text-slate-900">학원 학생 추가</h2>
              <p className="mt-1 text-sm text-slate-500">다른 반에 있는 학생도 이 반에 함께 넣을 수 있어요.</p>
              <ActionForm action={addExistingStudent} className="mt-3 space-y-2">
                <input type="hidden" name="classId" value={c.id} />
                <Select name="studentId" required defaultValue="">
                  <option value="" disabled>
                    학생 선택
                  </option>
                  {others.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name} {o.username ? `(${o.username})` : ""}
                    </option>
                  ))}
                </Select>
                <SubmitButton variant="outline" className="w-full">
                  추가
                </SubmitButton>
              </ActionForm>
            </Card>
          ) : null}

          <Card className="p-5">
            <h2 className="text-[15px] font-bold text-slate-900">반 정보</h2>
            <ActionForm action={updateClass} className="mt-3 space-y-2">
              <input type="hidden" name="id" value={c.id} />
              <Input name="name" defaultValue={c.name} required maxLength={40} />
              <Select name="grade" defaultValue={c.grade ?? ""}>
                <option value="">학년 (선택)</option>
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </Select>
              <SubmitButton variant="outline" className="w-full">
                저장
              </SubmitButton>
            </ActionForm>
            <form action={archiveClass.bind(null, c.id)} className="mt-4 border-t border-slate-100 pt-4">
              <ConfirmButton
                message={c.archived ? "이 반을 다시 운영 중으로 바꿀까요?" : "이 반을 보관할까요? 학생과 기록은 그대로 남아요."}
                className="text-sm font-semibold text-slate-500 hover:text-red-600"
              >
                {c.archived ? "보관 해제" : "반 보관하기"}
              </ConfirmButton>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
