import type { Metadata } from "next";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { academyMembers, user } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { regenerateTeacherCode, removeTeacher, updateAcademy } from "@/server/academy-actions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/forms";
import { Alert, Badge, Card, CardHeader, Field, Input, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "학원 설정" };

export default async function SettingsPage() {
  const ctx = await getTeacherContext();
  const a = ctx.academy;
  const isOwner = ctx.memberRole === "owner" || ctx.user.role === "admin";
  const teachers = await db
    .select({ id: user.id, name: user.name, email: user.email, role: academyMembers.role })
    .from(academyMembers)
    .innerJoin(user, eq(user.id, academyMembers.userId))
    .where(and(eq(academyMembers.academyId, a.id), inArray(academyMembers.role, ["owner", "teacher"])))
    .orderBy(asc(academyMembers.createdAt));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="학원 설정" desc="시험지 머리말에 들어가는 학원 이름·로고와 선생님 초대를 관리해요." />
      {!isOwner ? <Alert tone="amber" className="mb-6">설정은 원장님(학원을 만든 선생님)만 바꿀 수 있어요.</Alert> : null}
      <div className="space-y-6">
        <Card>
          <CardHeader title="학원 정보" />
          <ActionForm action={updateAcademy} className="space-y-4 p-5">
            <Field label="학원 이름">
              <Input name="name" defaultValue={a.name} maxLength={40} required disabled={!isOwner} />
            </Field>
            <Field label="로고" hint="시험지·리포트 머리말에 들어가요. PNG/JPG/SVG, 300KB 이하">
              <div className="flex items-center gap-4">
                {a.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.logoUrl} alt="학원 로고" className="h-14 w-auto rounded border border-slate-200 bg-white p-1" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded border border-dashed border-slate-300 text-xs text-slate-400">없음</div>
                )}
                <input type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={!isOwner} className="text-sm" />
                {a.logoUrl ? (
                  <label className="flex items-center gap-1.5 text-sm text-slate-500">
                    <input type="checkbox" name="removeLogo" disabled={!isOwner} /> 로고 지우기
                  </label>
                ) : null}
              </div>
            </Field>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="allowSelfStudy" defaultChecked={a.allowSelfStudy} disabled={!isOwner} className="mt-0.5 accent-brand-600" />
              <span>
                <b>학생 자습 허용</b>
                <span className="block text-slate-500">학생이 숙제 외에도 유형별 문제를 스스로 골라 풀 수 있어요.</span>
              </span>
            </label>
            {isOwner ? <SubmitButton>저장</SubmitButton> : null}
          </ActionForm>
        </Card>

        <Card>
          <CardHeader title="학생 아이디 형식" />
          <div className="p-5 text-sm text-slate-600">
            선생님이 만든 학생 계정은 <b className="font-mono text-slate-900">{a.studentPrefix}.아이디</b> 형식이에요. 다른 학원과 겹치지 않도록 자동으로 정해졌어요.
          </div>
        </Card>

        <Card>
          <CardHeader title="선생님" desc="다른 선생님은 가입 후 [코드로 참여]에 아래 코드를 입력하면 이 학원에 들어와요." />
          <div className="p-5">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <div>
                <div className="text-xs font-semibold text-slate-500">선생님 초대 코드</div>
                <div className="font-mono text-2xl font-bold tracking-[0.2em] text-navy">{a.joinCode}</div>
              </div>
              {isOwner ? (
                <form action={regenerateTeacherCode}>
                  <ConfirmButton message="새 코드를 만들면 이전 코드는 쓸 수 없어요. 계속할까요?" className="text-xs font-semibold text-slate-500 hover:text-brand-700">
                    새로 만들기
                  </ConfirmButton>
                </form>
              ) : null}
            </div>
            <ul className="mt-4 divide-y divide-slate-100">
              {teachers.map((t) => (
                <li key={t.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span>
                    <b className="text-slate-900">{t.name}</b> <span className="text-slate-500">{t.email}</span>
                    {t.role === "owner" ? <Badge tone="navy" className="ml-2">원장</Badge> : null}
                  </span>
                  {isOwner && t.role !== "owner" ? (
                    <form action={removeTeacher.bind(null, t.id)}>
                      <ConfirmButton message={`${t.name} 선생님을 학원에서 내보낼까요?`} className="text-xs font-semibold text-slate-400 hover:text-red-600">
                        내보내기
                      </ConfirmButton>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}
