import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { account } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { deleteMyAccount, updateMarketing, updateMyName } from "@/server/account-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { SimpleShell } from "@/components/simple-shell";
import { Badge, Card, Field, Input } from "@/components/ui";
import { PushToggle } from "@/components/push-toggle";
import { SignOutButton } from "@/components/nav";
import { ChangePasswordForm } from "./password-form";

export const metadata: Metadata = { title: "내 계정" };

const ROLE: Record<string, string> = { teacher: "선생님", student: "학생", admin: "운영자", pending: "가입 중" };
const PROVIDER: Record<string, string> = { credential: "이메일·비밀번호", google: "구글", kakao: "카카오", naver: "네이버" };

export default async function AccountPage() {
  const u = await requireUser();
  const accts = await db.select({ providerId: account.providerId }).from(account).where(eq(account.userId, u.id));
  const hasPassword = accts.some((a) => a.providerId === "credential");
  return (
    <SimpleShell title="내 계정">
      <div className="space-y-6">
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-bold text-slate-900">{u.name}</span>
            <Badge tone="blue">{ROLE[u.role] ?? u.role}</Badge>
            {u.managed ? <Badge tone="gray">학원 발급 계정</Badge> : null}
          </div>
          <p className="mt-1 text-sm text-slate-500">{u.username ? `아이디 ${u.username}` : u.email}</p>
          <p className="mt-1 text-xs text-slate-400">로그인 방식: {accts.map((a) => PROVIDER[a.providerId] ?? a.providerId).join(", ") || "-"}</p>
          {!u.managed ? (
            <ActionForm action={updateMyName} className="mt-4 flex max-w-sm gap-2">
              <Input name="name" defaultValue={u.name} maxLength={30} aria-label="이름" />
              <SubmitButton variant="outline">이름 저장</SubmitButton>
            </ActionForm>
          ) : null}
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-bold text-slate-900">알림</h2>
          <div className="mt-3">
            <PushToggle />
          </div>
          {!u.managed && u.role !== "student" ? (
            <ActionForm action={updateMarketing} className="mt-4 flex items-center gap-3 text-sm">
              <label className="flex items-center gap-2 text-slate-700">
                <input type="checkbox" name="marketing" defaultChecked={u.marketingConsent} className="accent-brand-600" />
                새 기능·이벤트 소식 이메일 받기 (선택)
              </label>
              <SubmitButton size="sm" variant="ghost">
                저장
              </SubmitButton>
            </ActionForm>
          ) : null}
        </Card>

        {hasPassword ? (
          <Card className="p-5">
            <h2 className="text-[15px] font-bold text-slate-900">비밀번호 바꾸기</h2>
            <ChangePasswordForm />
          </Card>
        ) : null}

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-slate-900">로그아웃</h2>
            <SignOutButton className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" />
          </div>
        </Card>

        {!u.managed && u.role !== "admin" ? (
          <details className="rounded-2xl border border-slate-200 bg-white p-5">
            <summary className="cursor-pointer text-sm font-semibold text-slate-500">회원 탈퇴</summary>
            <p className="mt-3 text-sm text-slate-600">
              탈퇴하면 이름·이메일 등 개인정보가 지워지고 다시 로그인할 수 없어요. 학원에 남은 풀이 기록은 이름 없이 통계로만 남아요.
            </p>
            <ActionForm action={deleteMyAccount} className="mt-3 flex max-w-sm gap-2">
              <Field label="확인을 위해 '탈퇴'라고 입력" className="flex-1">
                <Input name="confirm" autoComplete="off" />
              </Field>
              <SubmitButton variant="danger" className="self-end">
                탈퇴하기
              </SubmitButton>
            </ActionForm>
          </details>
        ) : null}
      </div>
    </SimpleShell>
  );
}
