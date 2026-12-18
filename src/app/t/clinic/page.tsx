import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { answers, submissions, user } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { addDays, kstDate } from "@/lib/dates";
import { spOne } from "@/lib/search-params";
import { assignmentFor, studentFor } from "@/server/access";
import { wrongQuestionIds } from "@/server/analytics";
import { createClinic } from "@/server/clinic-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Card, EmptyState, Field, Input, LinkButton, PageHeader, Select } from "@/components/ui";

export const metadata: Metadata = { title: "오답 클리닉" };

export default async function ClinicPage({ searchParams }: PageProps<"/t/clinic">) {
  const ctx = await getTeacherContext();
  const sp = await searchParams;
  const assignmentId = spOne(sp, "assignment");
  const studentId = spOne(sp, "student");
  const a = assignmentId ? await assignmentFor(ctx, assignmentId) : null;
  const st = studentId ? await studentFor(ctx, studentId) : null;
  if (!a && !st) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="오답 클리닉" desc="숙제 결과나 학생 화면에서 클리닉을 만들 수 있어요." />
        <Card>
          <EmptyState icon="🩺" title="숙제를 먼저 골라 주세요" desc="숙제 상세 화면의 [클리닉 만들기]를 누르면 틀린 문제와 같은 유형의 쌍둥이 문제를 학생별로 보낼 수 있어요." action={<LinkButton href="/t/assignments">숙제 목록</LinkButton>} />
        </Card>
      </div>
    );
  }

  let rows: { id: string; name: string; wrong: number }[] = [];
  if (a) {
    rows = await db
      .select({ id: user.id, name: user.name, wrong: sql<number>`count(${answers.id})::int` })
      .from(submissions)
      .innerJoin(user, eq(user.id, submissions.studentId))
      .leftJoin(answers, and(eq(answers.submissionId, submissions.id), eq(answers.isCorrect, false)))
      .where(and(eq(submissions.assignmentId, a.id), isNull(submissions.retryOfId), sql`${submissions.status} <> 'in_progress'`))
      .groupBy(user.id, user.name)
      .orderBy(asc(user.name));
  } else if (st) {
    rows = [{ id: st.id, name: st.name, wrong: (await wrongQuestionIds(st.id, { limit: 15 })).length }];
  }
  if (!rows.length && !st) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        back={a ? { href: `/t/assignments/${a.id}`, label: a.title } : { href: `/t/students/${st!.id}`, label: st!.name }}
        title="오답 클리닉"
        desc="틀린 문제와 같은 유형·비슷한 난이도의 다른 지문 문제(쌍둥이)를 학생마다 따로 만들어 숙제로 보내요."
      />
      <ActionForm action={createClinic} className="space-y-6">
        {a ? <input type="hidden" name="assignmentId" value={a.id} /> : null}
        <Card>
          <ul className="divide-y divide-slate-100">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-5 py-3">
                <input type="checkbox" name="studentId" value={r.id} defaultChecked={r.wrong > 0} disabled={r.wrong === 0} className="h-4 w-4 accent-brand-600" />
                <span className="flex-1 font-semibold text-slate-900">{r.name}</span>
                <span className="text-sm text-slate-500">{r.wrong ? `틀린 문제 ${r.wrong}개` : "모두 맞힘 🎉"}</span>
                {r.wrong ? (
                  <Link href={`/print/wrong?student=${r.id}${a ? `&assignment=${a.id}` : ""}`} target="_blank" className="text-xs font-semibold text-brand-700 hover:underline">
                    오답노트 PDF
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="틀린 문제 1개당 쌍둥이 문제">
            <Select name="perWrong" defaultValue="1">
              <option value="1">1문제</option>
              <option value="2">2문제</option>
              <option value="3">3문제</option>
            </Select>
          </Field>
          <Field label="마감일 (선택)">
            <Input type="datetime-local" name="dueAt" defaultValue={`${addDays(kstDate(), 3)}T22:00`} />
          </Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="includeOriginal" className="accent-brand-600" /> 틀린 원래 문제도 함께 넣기
          </label>
        </Card>
        <div className="flex justify-end">
          <SubmitButton size="lg" pendingText="만드는 중…">
            🩺 클리닉 숙제 보내기
          </SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}
