import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { Card, PageHeader, Stat } from "@/components/ui";
import { typeLabel } from "@/lib/question-types";

export const metadata: Metadata = { title: "운영자 대시보드" };

type Row = Record<string, number>;

export default async function AdminHome() {
  const [[u], [c], [a], daily, src] = await Promise.all([
    db.execute<Row>(sql`select
      count(*) filter (where role = 'teacher')::int as teachers,
      count(*) filter (where role = 'student')::int as students,
      count(*) filter (where role = 'student' and managed)::int as managed,
      count(*) filter (where created_at > now() - interval '7 days')::int as new7
      from "user" where not disabled`),
    db.execute<Row>(sql`select
      count(*) filter (where scope = 'public' and status = 'approved')::int as public_q,
      count(*) filter (where scope = 'academy' and status = 'approved')::int as academy_q,
      count(*) filter (where scope = 'public' and status in ('pending','draft'))::int as pending_q,
      count(*) filter (where source = 'ai')::int as ai_q
      from questions where not hidden`),
    db.execute<Row>(sql`select
      (select count(*)::int from academies where status = 'active') as academies,
      (select count(*)::int from submissions where submitted_at > now() - interval '7 days') as subs7,
      (select count(*)::int from answers an join submissions s on s.id = an.submission_id where s.submitted_at > now() - interval '7 days') as answers7,
      (select count(*)::int from ai_jobs where created_at > now() - interval '1 day') as ai1,
      (select count(*)::int from question_reports where status = 'open') as reports`),
    db.execute<{ d: string; n: number }>(sql`select to_char(date_trunc('day', submitted_at at time zone 'Asia/Seoul'), 'MM/DD') as d, count(*)::int as n
      from submissions where submitted_at > now() - interval '14 days' group by 1 order by 1`),
    db.execute<{ type: string; n: number }>(sql`select type, count(*)::int as n from questions where status = 'approved' and scope = 'public' and not hidden group by type order by n desc limit 12`),
  ]);
  const maxDaily = Math.max(1, ...daily.map((d) => d.n));
  return (
    <div className="space-y-6">
      <PageHeader title="대시보드" desc="서비스 이용 현황" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="선생님" value={u.teachers.toLocaleString()} sub={`학원 ${a.academies}곳`} />
        <Stat label="학생" value={u.students.toLocaleString()} sub={`학원 발급 ${u.managed}`} />
        <Stat label="최근 7일 가입" value={u.new7.toLocaleString()} />
        <Stat label="최근 7일 제출" value={a.subs7.toLocaleString()} sub={`풀이 ${a.answers7.toLocaleString()}문항`} />
        <Stat label="공용 문제" value={c.public_q.toLocaleString()} sub={`학원 문제 ${c.academy_q.toLocaleString()}`} />
        <Stat label="검수 대기" value={c.pending_q.toLocaleString()} tone={c.pending_q ? "bad" : "default"} />
        <Stat label="열린 신고" value={a.reports.toLocaleString()} tone={a.reports ? "bad" : "default"} />
        <Stat label="AI 요청 (24시간)" value={a.ai1.toLocaleString()} sub={`AI 문제 누적 ${c.ai_q}`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[15px] font-bold text-slate-900">최근 14일 제출 수</h2>
          {daily.length ? (
            <div className="mt-4 flex h-40 items-end gap-1.5" role="img" aria-label="일별 제출 수 막대그래프">
              {daily.map((d) => (
                <div key={d.d} className="flex flex-1 flex-col items-center gap-1" title={`${d.d}: ${d.n}건`}>
                  <span className="text-[10px] tabular-nums text-slate-500">{d.n}</span>
                  <div className="w-full rounded-t bg-[#257de0]" style={{ height: `${(d.n / maxDaily) * 120}px` }} />
                  <span className="text-[10px] text-slate-400">{d.d}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">아직 제출이 없어요.</p>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="text-[15px] font-bold text-slate-900">공용 문제 유형 분포 (상위)</h2>
          <ul className="mt-3 space-y-2">
            {src.map((s) => (
              <li key={s.type} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-3 text-sm">
                <span className="truncate text-slate-700">{typeLabel(s.type)}</span>
                <div className="h-3.5 rounded-sm bg-slate-100">
                  <div className="h-full rounded-r-[4px] bg-[#257de0]" style={{ width: `${(s.n / Math.max(1, src[0]?.n ?? 1)) * 100}%` }} />
                </div>
                <span className="text-right tabular-nums text-slate-900">{s.n}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
