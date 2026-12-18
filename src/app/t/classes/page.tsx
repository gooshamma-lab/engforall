import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { academyMembers, classStudents, classes, user } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { GRADES } from "@/lib/types";
import { fmtDate } from "@/lib/dates";
import { spOne } from "@/lib/search-params";
import { createClass } from "@/server/class-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, CardHeader, EmptyState, Input, Select } from "@/components/ui";

export const metadata: Metadata = { title: "반·학생" };

export default async function ClassesPage({ searchParams }: PageProps<"/t/classes">) {
  const ctx = await getTeacherContext();
  const sp = await searchParams;
  const q = spOne(sp, "q")?.trim();
  const showArchived = spOne(sp, "archived") === "1";

  const list = await db
    .select({
      c: classes,
      count: sql<number>`(select count(*)::int from ${classStudents} where ${classStudents.classId} = ${outer(classes.id)})`,
    })
    .from(classes)
    .where(and(eq(classes.academyId, ctx.academy.id), eq(classes.archived, showArchived)))
    .orderBy(asc(classes.name));

  const studentWhere = [eq(academyMembers.academyId, ctx.academy.id), eq(academyMembers.role, "student")];
  if (q) studentWhere.push(or(ilike(user.name, `%${q}%`), ilike(user.username, `%${q}%`))!);
  const students = await db
    .select({
      id: user.id,
      name: user.name,
      username: user.username,
      email: user.email,
      managed: user.managed,
      disabled: user.disabled,
      lastActiveDate: user.lastActiveDate,
      classNames: sql<string | null>`(select string_agg(c.name, ', ') from ${classStudents} cs join ${classes} c on c.id = cs.class_id where cs.student_id = ${outer(user.id)} and c.academy_id = ${ctx.academy.id})`,
    })
    .from(academyMembers)
    .innerJoin(user, eq(user.id, academyMembers.userId))
    .where(and(...studentWhere))
    .orderBy(asc(user.name))
    .limit(300);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">반·학생</h1>
          <p className="mt-1 text-sm text-slate-500">반을 만들고 학생 계정을 한 번에 만들어 나눠 주세요.</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={showArchived ? "보관한 반" : `반 ${list.length}개`}
              action={
                <Link href={showArchived ? "/t/classes" : "/t/classes?archived=1"} className="text-sm font-medium text-slate-500 hover:text-slate-800">
                  {showArchived ? "← 운영 중인 반" : "보관한 반 보기"}
                </Link>
              }
            />
            {list.length === 0 ? (
              <EmptyState icon="👥" title={showArchived ? "보관한 반이 없어요" : "아직 반이 없어요"} desc="오른쪽에서 첫 반을 만들어 보세요." />
            ) : (
              <ul className="grid gap-3 p-4 sm:grid-cols-2">
                {list.map(({ c, count }) => (
                  <li key={c.id}>
                    <Link
                      href={`/t/classes/${c.id}`}
                      className="block rounded-xl border border-slate-200 p-4 transition hover:border-brand-300 hover:shadow-card"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold text-slate-900">{c.name}</span>
                        {c.grade ? <Badge tone="blue">{c.grade}</Badge> : null}
                      </div>
                      <div className="mt-2 text-sm text-slate-500">학생 {count}명 · {fmtDate(c.createdAt)} 개설</div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="학원 전체 학생" desc="학생을 누르면 성적·풀이 기록을 볼 수 있어요." />
            <form className="flex gap-2 border-b border-slate-100 px-5 py-3">
              <Input name="q" defaultValue={q} placeholder="이름 또는 아이디 검색" className="max-w-xs" />
              <button className="rounded-lg bg-slate-100 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-200">검색</button>
            </form>
            {students.length === 0 ? (
              <EmptyState icon="🧑‍🎓" title={q ? "검색 결과가 없어요" : "아직 학생이 없어요"} desc="반에 들어가서 학생 계정을 만들어 주세요." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5">이름</th>
                      <th className="px-3 py-2.5">아이디</th>
                      <th className="px-3 py-2.5">반</th>
                      <th className="px-3 py-2.5">최근 학습</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="px-5 py-2.5">
                          <Link href={`/t/students/${s.id}`} className="font-semibold text-slate-900 hover:text-brand-700">
                            {s.name}
                          </Link>
                          {s.disabled ? <Badge tone="red" className="ml-2">정지</Badge> : null}
                          {!s.managed ? <Badge tone="gray" className="ml-2">직접 가입</Badge> : null}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{s.username ?? s.email}</td>
                        <td className="px-3 py-2.5 text-slate-600">{s.classNames ?? <span className="text-slate-400">반 없음</span>}</td>
                        <td className="px-3 py-2.5 text-slate-500">{s.lastActiveDate ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="text-[15px] font-bold text-slate-900">새 반 만들기</h2>
            <ActionForm action={createClass} className="mt-4 space-y-3">
              <Input name="name" placeholder="예: 고1 화목 A반" required maxLength={40} />
              <Select name="grade" defaultValue="">
                <option value="">학년 (선택)</option>
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </Select>
              <SubmitButton className="w-full">반 만들기</SubmitButton>
            </ActionForm>
          </Card>
          <Card className="p-5 text-sm leading-relaxed text-slate-600">
            <h2 className="mb-2 text-[15px] font-bold text-slate-900">학생이 들어오는 방법</h2>
            <ol className="list-decimal space-y-1.5 pl-4">
              <li>
                <b>선생님이 계정 만들기</b> — 반에서 이름만 입력하면 아이디·비밀번호가 바로 만들어져요. 이메일이 필요 없어요.
              </li>
              <li>
                <b>학생이 직접 가입</b> — 학생이 가입한 뒤 반 코드(반 화면에 표시)를 입력하면 들어와요.
              </li>
            </ol>
            <p className="mt-3 text-xs text-slate-500">
              학생 아이디는 <span className="font-mono">{ctx.academy.studentPrefix}.아이디</span> 형식이에요.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
