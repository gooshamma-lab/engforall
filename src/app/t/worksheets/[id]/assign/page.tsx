import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { classStudents, classes, user } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { addDays, kstDate } from "@/lib/dates";
import { spOne } from "@/lib/search-params";
import { worksheetFor } from "@/server/access";
import { createAssignment } from "@/server/assignment-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Card, EmptyState, Field, Input, LinkButton, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "숙제 내기" };

export default async function AssignPage({ params, searchParams }: PageProps<"/t/worksheets/[id]/assign">) {
  const { id } = await params;
  const sp = await searchParams;
  const ctx = await getTeacherContext();
  const ws = await worksheetFor(ctx, id);
  if (!ws) notFound();
  const preselect = spOne(sp, "class");

  const cls = await db
    .select()
    .from(classes)
    .where(and(eq(classes.academyId, ctx.academy.id), eq(classes.archived, false)))
    .orderBy(asc(classes.name));
  const members = await db
    .select({ classId: classStudents.classId, id: user.id, name: user.name })
    .from(classStudents)
    .innerJoin(user, eq(user.id, classStudents.studentId))
    .innerJoin(classes, eq(classes.id, classStudents.classId))
    .where(eq(classes.academyId, ctx.academy.id))
    .orderBy(asc(user.name));
  const byClass = new Map<string, { id: string; name: string }[]>();
  for (const m of members) byClass.set(m.classId, [...(byClass.get(m.classId) ?? []), m]);

  const defaultDue = `${addDays(kstDate(), ws.kind === "mock" ? 7 : 2)}T22:00`;
  const defaultLimit = ws.kind === "mock" ? 50 : "";

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader back={{ href: `/t/worksheets/${ws.id}`, label: ws.title }} title="숙제 내기" desc={`${ws.questionCount}문항 · ${ws.totalPoints}점`} />
      {cls.length === 0 ? (
        <Card>
          <EmptyState icon="👥" title="먼저 반을 만들어 주세요" desc="숙제는 반 단위로 낼 수 있어요." action={<LinkButton href="/t/classes">반 만들기</LinkButton>} />
        </Card>
      ) : (
        <ActionForm action={createAssignment} className="space-y-6">
          <input type="hidden" name="worksheetId" value={ws.id} />
          <Card className="p-5">
            <h2 className="mb-1 text-[15px] font-bold text-slate-900">받을 반</h2>
            <p className="mb-4 text-sm text-slate-500">학생을 따로 고르지 않으면 반 전체에게 나가요.</p>
            <ul className="space-y-2">
              {cls.map((c) => {
                const st = byClass.get(c.id) ?? [];
                return (
                  <li key={c.id} className="rounded-lg border border-slate-200">
                    <label className="flex cursor-pointer items-center gap-3 px-4 py-3">
                      <input type="checkbox" name="classId" value={c.id} defaultChecked={preselect === c.id || cls.length === 1} className="h-4 w-4 accent-brand-600" />
                      <span className="font-semibold text-slate-900">{c.name}</span>
                      <span className="text-sm text-slate-500">{st.length}명</span>
                    </label>
                    {st.length > 0 ? (
                      <details className="border-t border-slate-100 px-4 py-2">
                        <summary className="cursor-pointer text-sm text-slate-500">일부 학생만 고르기</summary>
                        <div className="mt-2 grid grid-cols-2 gap-1.5 pb-1 sm:grid-cols-4">
                          {st.map((s) => (
                            <label key={s.id} className="flex items-center gap-2 text-sm">
                              <input type="checkbox" name={`s_${c.id}`} value={s.id} className="accent-brand-600" />
                              {s.name}
                            </label>
                          ))}
                        </div>
                      </details>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="숙제 이름" className="sm:col-span-2">
              <Input name="title" defaultValue={ws.title} maxLength={80} />
            </Field>
            <Field label="마감일" hint="비워 두면 마감 없이 언제든 풀 수 있어요.">
              <Input type="datetime-local" name="dueAt" defaultValue={defaultDue} />
            </Field>
            <Field label="제한 시간 (분)" hint="비워 두면 시간 제한 없음">
              <Input type="number" name="timeLimitMin" min={1} max={300} defaultValue={defaultLimit} placeholder="예: 40" />
            </Field>
            <div className="sm:col-span-2">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">푸는 방법</span>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  ["both", "온라인 + 종이", "학생이 고를 수 있어요"],
                  ["online", "온라인만", "앱에서 문제를 풀어요"],
                  ["paper", "종이만", "인쇄본을 풀고 답만 입력"],
                ].map(([v, l, d]) => (
                  <label key={v} className="flex cursor-pointer gap-2 rounded-lg border border-slate-200 p-3 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                    <input type="radio" name="mode" value={v} defaultChecked={v === "both"} className="mt-0.5 accent-brand-600" />
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">{l}</span>
                      <span className="block text-xs text-slate-500">{d}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" name="allowRetry" defaultChecked className="h-4 w-4 accent-brand-600" />
              <span>
                <b>틀린 문제 다시 풀기</b> 허용 <span className="text-slate-500">(점수는 첫 제출 기준으로 기록돼요)</span>
              </span>
            </label>
          </Card>

          <div className="flex justify-end gap-2">
            <LinkButton href={`/t/worksheets/${ws.id}`} variant="ghost">
              취소
            </LinkButton>
            <SubmitButton size="lg" pendingText="보내는 중…">
              📤 숙제 보내기
            </SubmitButton>
          </div>
        </ActionForm>
      )}
    </div>
  );
}
