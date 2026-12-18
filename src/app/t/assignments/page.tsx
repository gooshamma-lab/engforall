import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, sql, type SQL } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { answers, assignmentTargets, assignments, classes, submissions, worksheets } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { fmtDate, relativeDue } from "@/lib/dates";
import { qs, spOne } from "@/lib/search-params";
import { Alert, Badge, Card, EmptyState, LinkButton, PageHeader, ProgressBar, Select, Tabs, pct } from "@/components/ui";

export const metadata: Metadata = { title: "숙제·채점" };

export default async function AssignmentsPage({ searchParams }: PageProps<"/t/assignments">) {
  const ctx = await getTeacherContext();
  const sp = await searchParams;
  const tab = spOne(sp, "tab") ?? "active";
  const classId = spOne(sp, "class");

  const where: SQL[] = [eq(assignments.academyId, ctx.academy.id)];
  if (classId) where.push(eq(assignments.classId, classId));
  if (tab === "active") where.push(sql`(${assignments.status} = 'active' and (${assignments.dueAt} is null or ${assignments.dueAt} > now() - interval '1 day'))`);
  if (tab === "closed") where.push(sql`(${assignments.status} = 'closed' or ${assignments.dueAt} <= now() - interval '1 day')`);
  if (tab === "grading")
    where.push(
      sql`exists (select 1 from ${answers} an join ${submissions} s on s.id = an.submission_id where s.assignment_id = ${outer(assignments.id)} and s.status = 'submitted' and an.is_correct is null)`,
    );

  const rows = await db
    .select({
      a: assignments,
      className: classes.name,
      questionCount: worksheets.questionCount,
      targets: sql<number>`(select count(*)::int from ${assignmentTargets} where ${assignmentTargets.assignmentId} = ${outer(assignments.id)})`,
      done: sql<number>`(select count(distinct s.student_id)::int from ${submissions} s where s.assignment_id = ${outer(assignments.id)} and s.status <> 'in_progress')`,
      pending: sql<number>`(select count(*)::int from ${answers} an join ${submissions} s on s.id = an.submission_id where s.assignment_id = ${outer(assignments.id)} and s.status = 'submitted' and an.is_correct is null)`,
      avg: sql<number | null>`(select avg(s.score / nullif(s.max_score, 0)) * 100 from ${submissions} s where s.assignment_id = ${outer(assignments.id)} and s.status = 'graded' and s.attempt_no = 1)`,
    })
    .from(assignments)
    .innerJoin(worksheets, eq(worksheets.id, assignments.worksheetId))
    .leftJoin(classes, eq(classes.id, assignments.classId))
    .where(and(...where))
    .orderBy(desc(assignments.createdAt))
    .limit(100);

  const cls = await db
    .select({ id: classes.id, name: classes.name })
    .from(classes)
    .where(and(eq(classes.academyId, ctx.academy.id), eq(classes.archived, false)))
    .orderBy(asc(classes.name));

  return (
    <div>
      <PageHeader
        title="숙제·채점"
        desc="낸 숙제의 제출 현황을 보고 서술형 답안을 확정해요."
        action={<LinkButton href="/t/worksheets">📤 새 숙제 내기</LinkButton>}
      />
      {sp.created ? <Alert tone="green" className="mb-4">{sp.created}개 반에 숙제를 보냈어요. 학생들에게 알림이 갔어요.</Alert> : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          active={tab}
          items={[
            { key: "active", label: "진행 중", href: `/t/assignments${qs(sp, { tab: null, created: null })}` },
            { key: "grading", label: "채점 대기", href: `/t/assignments${qs(sp, { tab: "grading", created: null })}` },
            { key: "closed", label: "마감", href: `/t/assignments${qs(sp, { tab: "closed", created: null })}` },
            { key: "all", label: "전체", href: `/t/assignments${qs(sp, { tab: "all", created: null })}` },
          ]}
        />
        <form className="mb-5 flex gap-2">
          {tab !== "active" ? <input type="hidden" name="tab" value={tab} /> : null}
          <Select name="class" defaultValue={classId ?? ""} className="h-9 w-44">
            <option value="">모든 반</option>
            {cls.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <button className="rounded-lg bg-slate-100 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-200">보기</button>
        </form>
      </div>

      <Card>
        {rows.length === 0 ? (
          <EmptyState icon="✅" title={tab === "grading" ? "채점할 답안이 없어요" : "숙제가 없어요"} desc="시험지를 만든 뒤 [숙제로 내기]를 눌러 반에 보내 보세요." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map(({ a, className, questionCount, targets, done, pending, avg }) => {
              const due = relativeDue(a.dueAt);
              const closed = a.status === "closed";
              return (
                <li key={a.id}>
                  <Link href={`/t/assignments/${a.id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-semibold text-slate-900">{a.title}</span>
                        {className ? <Badge tone="blue">{className}</Badge> : null}
                        {a.kind === "mock" ? <Badge tone="navy">모의고사</Badge> : a.kind === "clinic" ? <Badge tone="amber">클리닉</Badge> : null}
                        {pending > 0 ? <Badge tone="violet">채점 대기 {pending}</Badge> : null}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {questionCount}문항 · {fmtDate(a.createdAt)} 출제 ·{" "}
                        <span className={closed ? "" : due.tone === "danger" ? "text-red-600" : due.tone === "warn" ? "text-amber-600" : ""}>
                          {closed ? "마감됨" : a.dueAt ? `${fmtDate(a.dueAt, true)} 마감 (${due.label})` : "마감 없음"}
                        </span>
                      </div>
                    </div>
                    <div className="w-20 text-right">
                      <div className="text-xs text-slate-500">평균</div>
                      <div className="font-bold tabular-nums text-slate-900">{pct(avg)}</div>
                    </div>
                    <div className="w-32">
                      <ProgressBar value={targets ? (done / targets) * 100 : 0} tone={done === targets ? "green" : "brand"} />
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
  );
}
