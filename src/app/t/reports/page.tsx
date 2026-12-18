import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { classes, reports, user } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { fmtDate } from "@/lib/dates";
import { createClassReports } from "@/server/report-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, CardHeader, EmptyState, PageHeader, Select } from "@/components/ui";

export const metadata: Metadata = { title: "리포트" };

export default async function ReportsPage() {
  const ctx = await getTeacherContext();
  const list = await db
    .select({ r: reports, name: user.name })
    .from(reports)
    .innerJoin(user, eq(user.id, reports.studentId))
    .where(eq(reports.academyId, ctx.academy.id))
    .orderBy(desc(reports.createdAt))
    .limit(100);
  const cls = await db
    .select({ id: classes.id, name: classes.name })
    .from(classes)
    .where(and(eq(classes.academyId, ctx.academy.id), eq(classes.archived, false)))
    .orderBy(asc(classes.name));

  return (
    <div>
      <PageHeader title="학부모 리포트" desc="학부모님은 로그인 없이 링크로 리포트를 볼 수 있어요. 매달 1일에는 지난달 리포트가 자동으로 만들어져요." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader title="만든 리포트" />
          {list.length === 0 ? (
            <EmptyState icon="📊" title="아직 리포트가 없어요" desc="오른쪽에서 반 전체 리포트를 만들거나, 학생 화면에서 한 명씩 만들 수 있어요." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {list.map(({ r, name }) => (
                <li key={r.id}>
                  <Link href={`/t/reports/${r.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900">{name}</div>
                      <div className="text-xs text-slate-500">
                        {r.data.periodLabel} · {fmtDate(r.createdAt)} 생성
                      </div>
                    </div>
                    {r.createdBy ? null : <Badge>자동</Badge>}
                    {r.teacherComment ? <Badge tone="green">코멘트</Badge> : <Badge tone="amber">코멘트 없음</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="h-fit p-5">
          <h2 className="text-[15px] font-bold text-slate-900">반 전체 리포트 만들기</h2>
          <ActionForm action={createClassReports} className="mt-3 space-y-3">
            <Select name="classId" required defaultValue="">
              <option value="" disabled>
                반 선택
              </option>
              {cls.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select name="period" defaultValue="lastMonth">
              <option value="lastMonth">지난달</option>
              <option value="thisMonth">이번 달 (오늘까지)</option>
              <option value="30d">최근 30일</option>
            </Select>
            <SubmitButton className="w-full" pendingText="만드는 중…">
              리포트 만들기
            </SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
