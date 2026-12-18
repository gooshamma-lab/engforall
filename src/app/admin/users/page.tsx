import type { Metadata } from "next";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { academyMembers, academies, user } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { spOne } from "@/lib/search-params";
import { fmtDate } from "@/lib/dates";
import { setUserDisabled, setUserRole } from "@/server/admin-actions";
import { ActionButton } from "@/components/action-button";
import { Badge, Card, Input, PageHeader, Select } from "@/components/ui";

export const metadata: Metadata = { title: "회원 관리" };

const ROLE: Record<string, string> = { teacher: "선생님", student: "학생", admin: "운영자", pending: "가입 중" };

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const q = (spOne(sp, "q") ?? "").trim();
  const role = spOne(sp, "role") ?? "";
  const conds: SQL[] = [];
  if (q) conds.push(or(ilike(user.name, `%${q}%`), ilike(user.email, `%${q}%`), ilike(user.username, `%${q}%`))!);
  if (role) conds.push(eq(user.role, role));
  const rows = await db
    .select({
      u: user,
      academy: sql<string | null>`(select a.name from ${academyMembers} m join ${academies} a on a.id = m.academy_id where m.user_id = ${outer(user.id)} limit 1)`,
    })
    .from(user)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(user.createdAt))
    .limit(100);
  return (
    <div>
      <PageHeader title="회원" desc="최근 가입 순 100명까지 보여요. 이름·이메일·아이디로 찾을 수 있어요." />
      <form className="mb-4 flex flex-wrap gap-2">
        <div className="min-w-0 flex-1">
          <Input name="q" defaultValue={q} placeholder="이름, 이메일, 아이디" />
        </div>
        <div className="w-36">
          <Select name="role" defaultValue={role}>
            <option value="">전체</option>
            {Object.entries(ROLE).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </div>
        <button className="rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white">찾기</button>
      </form>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
            <tr>
              <th className="px-4 py-2.5">이름</th>
              <th className="px-3 py-2.5">로그인</th>
              <th className="px-3 py-2.5">역할</th>
              <th className="px-3 py-2.5">학원</th>
              <th className="px-3 py-2.5">가입일</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(({ u, academy }) => (
              <tr key={u.id} className={u.disabled ? "bg-slate-50 text-slate-400" : ""}>
                <td className="px-4 py-2.5 font-semibold">
                  {u.name} {u.disabled ? <Badge tone="red">정지</Badge> : null}
                </td>
                <td className="px-3 py-2.5 text-slate-500">{u.username ?? u.email}</td>
                <td className="px-3 py-2.5">
                  <Badge tone={u.role === "admin" ? "amber" : u.role === "teacher" ? "blue" : "gray"}>{ROLE[u.role] ?? u.role}</Badge>
                  {u.managed ? <span className="ml-1 text-xs text-slate-400">학원 발급</span> : null}
                </td>
                <td className="px-3 py-2.5 text-slate-600">{academy ?? "-"}</td>
                <td className="px-3 py-2.5 text-slate-500">{fmtDate(u.createdAt)}</td>
                <td className="px-3 py-2.5 text-right">
                  {u.id !== me.id ? (
                    <span className="inline-flex gap-1">
                      {!u.managed && u.role === "teacher" ? (
                        <ActionButton action={setUserRole.bind(null, u.id, "admin")} variant="ghost" size="sm" confirmText={`${u.name}님을 운영자로 만들까요?`}>
                          운영자로
                        </ActionButton>
                      ) : null}
                      <ActionButton action={setUserDisabled.bind(null, u.id, !u.disabled)} variant="ghost" size="sm" confirmText={u.disabled ? undefined : `${u.name}님을 정지할까요? 바로 로그아웃돼요.`}>
                        {u.disabled ? "정지 해제" : "정지"}
                      </ActionButton>
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">나</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
