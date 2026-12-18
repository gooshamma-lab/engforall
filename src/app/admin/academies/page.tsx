import type { Metadata } from "next";
import { desc, eq, sql } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { academies, academyMembers, assignments, questions, user } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { fmtDate } from "@/lib/dates";
import { setAcademyStatus } from "@/server/admin-actions";
import { ActionButton } from "@/components/action-button";
import { Badge, Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "학원 관리" };

export default async function AdminAcademiesPage() {
  await requireAdmin();
  const rows = await db
    .select({
      a: academies,
      owner: user.name,
      ownerEmail: user.email,
      teachers: sql<number>`(select count(*)::int from ${academyMembers} m where m.academy_id = ${outer(academies.id)} and m.role in ('owner','teacher'))`,
      students: sql<number>`(select count(*)::int from ${academyMembers} m where m.academy_id = ${outer(academies.id)} and m.role = 'student')`,
      hw: sql<number>`(select count(*)::int from ${assignments} x where x.academy_id = ${outer(academies.id)})`,
      qs: sql<number>`(select count(*)::int from ${questions} x where x.academy_id = ${outer(academies.id)} and not x.hidden)`,
    })
    .from(academies)
    .innerJoin(user, eq(user.id, academies.ownerId))
    .orderBy(desc(academies.createdAt))
    .limit(200);
  return (
    <div>
      <PageHeader title="학원" desc="학원별 이용 현황. 정책 위반 시 이용을 멈출 수 있어요." />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
            <tr>
              <th className="px-4 py-2.5">학원</th>
              <th className="px-3 py-2.5">원장</th>
              <th className="px-3 py-2.5 text-right">선생님</th>
              <th className="px-3 py-2.5 text-right">학생</th>
              <th className="px-3 py-2.5 text-right">숙제</th>
              <th className="px-3 py-2.5 text-right">자체 문제</th>
              <th className="px-3 py-2.5">개설</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(({ a, owner, ownerEmail, teachers, students, hw, qs }) => (
              <tr key={a.id} className={a.status === "suspended" ? "bg-slate-50 text-slate-400" : ""}>
                <td className="px-4 py-2.5 font-semibold">
                  {a.name} {a.isSolo ? <Badge>1인</Badge> : null} {a.status === "suspended" ? <Badge tone="red">정지</Badge> : null}
                </td>
                <td className="px-3 py-2.5">
                  {owner} <span className="text-xs text-slate-400">{ownerEmail}</span>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{teachers}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{students}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{hw}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{qs}</td>
                <td className="px-3 py-2.5 text-slate-500">{fmtDate(a.createdAt)}</td>
                <td className="px-3 py-2.5 text-right">
                  <ActionButton
                    action={setAcademyStatus.bind(null, a.id, a.status === "suspended" ? "active" : "suspended")}
                    variant="ghost"
                    size="sm"
                    confirmText={a.status === "suspended" ? undefined : `${a.name}의 이용을 멈출까요? 소속 선생님이 접속할 수 없게 돼요.`}
                  >
                    {a.status === "suspended" ? "다시 열기" : "이용 정지"}
                  </ActionButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
