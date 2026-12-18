import type { Metadata } from "next";
import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { passages, textbookUnits, textbooks } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { GRADES } from "@/lib/types";
import { createTextbook } from "@/server/admin-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Alert, Badge, Card, CardHeader, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";

export const metadata: Metadata = { title: "교과서·단원" };

export default async function ContentPage() {
  await requireAdmin();
  const rows = await db
    .select({
      t: textbooks,
      units: sql<number>`(select count(*)::int from ${textbookUnits} where ${textbookUnits.textbookId} = ${outer(textbooks.id)})`,
      passages: sql<number>`(select count(*)::int from ${passages} p join ${textbookUnits} u on u.id = p.textbook_unit_id where u.textbook_id = ${outer(textbooks.id)})`,
    })
    .from(textbooks)
    .orderBy(asc(textbooks.grade), asc(textbooks.publisher), asc(textbooks.title));
  return (
    <div>
      <PageHeader title="교과서·단원" desc="선생님이 내신 문제를 만들 때 고르는 교과서·단원·본문을 관리해요." />
      <Alert tone="amber" className="mb-6">
        교과서 본문은 출판사에 저작권이 있어요. 공용으로 등록하기 전에 이용 허락(라이선스) 범위를 꼭 확인하세요. 허락이 없다면 단원 제목만 등록하고, 본문은 각 학원이 ‘내 지문으로 변형’으로 직접 넣도록 안내하는 방법도 있어요.
      </Alert>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader title={`교과서 ${rows.length}권`} />
          <ul className="divide-y divide-slate-100">
            {rows.map(({ t, units, passages: n }) => (
              <li key={t.id}>
                <Link href={`/admin/content/${t.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50">
                  <Badge tone="blue">{t.grade}</Badge>
                  <span className="flex-1 font-semibold text-slate-900">
                    {t.title} <span className="font-normal text-slate-500">· {t.publisher}</span>
                  </span>
                  <span className="text-sm text-slate-500">
                    단원 {units} · 본문 {n}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="h-fit p-5">
          <h2 className="text-[15px] font-bold text-slate-900">교과서 추가</h2>
          <ActionForm action={createTextbook} className="mt-3 space-y-3">
            <Field label="출판사">
              <Input name="publisher" required placeholder="예: 능률(김성곤)" />
            </Field>
            <Field label="교과서 이름">
              <Input name="title" required placeholder="예: 고등 영어" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="학년">
                <Select name="grade" defaultValue="고1">
                  {GRADES.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </Select>
              </Field>
              <Field label="개정 연도">
                <Input name="year" type="number" placeholder="2025" />
              </Field>
            </div>
            <Field label="단원 (한 줄에 하나, 선택)">
              <Textarea name="units" rows={5} placeholder={"Lesson 1. The Part You Play\nLesson 2. ..."} />
            </Field>
            <SubmitButton className="w-full">추가</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
