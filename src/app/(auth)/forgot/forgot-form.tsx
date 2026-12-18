"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button, Card, Field, Input } from "@/components/ui";

export function ForgotForm() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setBusy(true);
    // 가입 여부를 알려 주지 않도록 결과와 상관없이 같은 안내를 보여 준다
    await authClient.requestPasswordReset({ email, redirectTo: "/reset" }).catch(() => null);
    setBusy(false);
    setSent(true);
  }
  return (
    <Card className="w-full max-w-[420px] p-6 md:p-8">
      <h1 className="text-2xl font-bold text-slate-900">비밀번호 찾기</h1>
      {sent ? (
        <div className="mt-4 space-y-3 text-sm text-slate-600">
          <p>입력한 이메일로 가입된 계정이 있으면 비밀번호 재설정 링크를 보냈어요. 메일함(스팸함 포함)을 확인해 주세요.</p>
          <Link href="/login" className="font-semibold text-brand-700">
            로그인으로 돌아가기
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <Field label="가입한 이메일">
            <Input name="email" type="email" required autoComplete="email" />
          </Field>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "보내는 중…" : "재설정 링크 받기"}
          </Button>
          <p className="text-xs leading-relaxed text-slate-500">
            학원에서 아이디를 받은 학생은 이메일이 없어요. 담당 선생님께 비밀번호 초기화를 요청해 주세요. 카카오·네이버·구글로 가입했다면 해당 버튼으로 로그인하세요.
          </p>
        </form>
      )}
    </Card>
  );
}
