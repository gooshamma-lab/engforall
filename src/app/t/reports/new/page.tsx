import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTeacherContext } from "@/lib/session";
import { addDays, kstDate } from "@/lib/dates";
import { spOne } from "@/lib/search-params";
import { studentFor } from "@/server/access";
import { createReportAction } from "@/server/report-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";

export const metadata: Metadata = { title: "리포트 만들기" };

export default async function NewReportPage({ searchParams }: PageProps<"/t/reports/new">) {
  const ctx = await getTeacherContext();
  const sp = await searchParams;
  const st = await studentFor(ctx, spOne(sp, "student") ?? "");
  if (!st) notFound();
  const today = kstDate();
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader back={{ href: `/t/students/${st.id}`, label: st.name }} title={`${st.name} 학생 리포트`} />
      <Card className="p-5">
        <ActionForm action={createReportAction} className="space-y-4">
          <input type="hidden" name="studentId" value={st.id} />
          <Field label="기간">
            <Select name="period" defaultValue="30d">
              <option value="30d">최근 30일</option>
              <option value="thisMonth">이번 달 (오늘까지)</option>
              <option value="lastMonth">지난달</option>
              <option value="custom">직접 지정 (아래 날짜)</option>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="시작일">
              <Input type="date" name="start" defaultValue={addDays(today, -13)} />
            </Field>
            <Field label="종료일">
              <Input type="date" name="end" defaultValue={today} />
            </Field>
          </div>
          <Field label="선생님 한마디" hint="학부모님께 보이는 글이에요. 나중에 고칠 수 있어요.">
            <Textarea name="comment" rows={5} placeholder="예: 이번 달 빈칸 추론 정답률이 크게 올랐어요. 다음 달에는 순서 배열 유형을 집중적으로 연습할 예정입니다." />
          </Field>
          <SubmitButton className="w-full" pendingText="만드는 중…">
            리포트 만들기
          </SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}
