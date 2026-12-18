"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button, Card, Field, Input } from "@/components/ui";

export function ResetForm({ token, invalid }: { token: string | null; invalid: boolean }) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const pw = String(fd.get("pw") ?? "");
    if (pw.length < 8) return setMsg("비밀번호는 8자 이상이어야 해요.");
    if (pw !== fd.get("pw2")) return setMsg("비밀번호가 서로 달라요.");
    setBusy(true);
    const res = await authClient.resetPassword({ newPassword: pw, token: token! });
    setBusy(false);
    if (res.error) return setMsg("링크가 만료되었거나 이미 사용되었어요. 다시 요청해 주세요.");
    setDone(true);
  }
  return (
    <Card className="w-full max-w-[420px] p-6 md:p-8">
      <h1 className="text-2xl font-bold text-slate-900">새 비밀번호</h1>
      {invalid ? (
        <p className="mt-4 text-sm text-slate-600">
          링크가 올바르지 않거나 만료되었어요.{" "}
          <Link href="/forgot" className="font-semibold text-brand-700">
            다시 요청하기
          </Link>
        </p>
      ) : done ? (
        <p className="mt-4 text-sm text-slate-600">
          비밀번호를 바꿨어요.{" "}
          <Link href="/login" className="font-semibold text-brand-700">
            로그인하기
          </Link>
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <Field label="새 비밀번호 (8자 이상)">
            <Input name="pw" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
          <Field label="새 비밀번호 확인">
            <Input name="pw2" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
          {msg ? <p className="text-sm text-red-600">{msg}</p> : null}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "저장 중…" : "비밀번호 저장"}
          </Button>
        </form>
      )}
    </Card>
  );
}
