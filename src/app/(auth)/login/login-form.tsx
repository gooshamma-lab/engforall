"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button, Card, Input, Label, cn } from "@/components/ui";
import { SocialButtons } from "../social-buttons";

export function LoginForm({ providers, initialTab, error }: { providers: string[]; initialTab: "email" | "student"; error?: string }) {
  const router = useRouter();
  const [tab, setTab] = useState(initialTab);
  const [msg, setMsg] = useState<string | null>(error ? "소셜 로그인에 실패했어요. 다시 시도해 주세요." : null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setMsg(null);
    const password = String(fd.get("password") ?? "");
    const res =
      tab === "email"
        ? await authClient.signIn.email({ email: String(fd.get("email") ?? "").trim(), password })
        : await authClient.signIn.username({ username: String(fd.get("username") ?? "").trim().toLowerCase(), password });
    setBusy(false);
    if (res.error) {
      setMsg(
        res.error.status === 401 || /invalid/i.test(res.error.message ?? "")
          ? tab === "email"
            ? "이메일 또는 비밀번호가 맞지 않아요."
            : "아이디 또는 비밀번호가 맞지 않아요. 선생님께 받은 아이디를 확인해 주세요."
          : (res.error.message ?? "로그인에 실패했어요."),
      );
      return;
    }
    router.replace("/home");
    router.refresh();
  }

  return (
    <Card className="w-full max-w-[420px] p-6 md:p-8">
      <h1 className="text-2xl font-bold text-slate-900">로그인</h1>
      <div className="mt-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-semibold">
        {(
          [
            ["email", "선생님 · 개인 학생"],
            ["student", "학원 학생 (아이디)"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setTab(k);
              setMsg(null);
            }}
            className={cn("rounded-md py-2", tab === k ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "email" ? <SocialButtons providers={providers} /> : null}
        <form onSubmit={onSubmit} className="space-y-4">
          {tab === "email" ? (
            <div>
              <Label htmlFor="email">이메일</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
            </div>
          ) : (
            <div>
              <Label htmlFor="username">아이디</Label>
              <Input
                id="username"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                required
                placeholder="예: abcd.minsu"
              />
              <p className="mt-1 text-xs text-slate-500">선생님이 알려준 아이디를 점(.)까지 그대로 입력하세요.</p>
            </div>
          )}
          <div>
            <Label htmlFor="password">비밀번호</Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          {msg ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{msg}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "로그인 중…" : "로그인"}
          </Button>
        </form>
        <div className="mt-5 flex justify-between text-sm text-slate-500">
          {tab === "email" ? (
            <Link href="/forgot" className="hover:text-slate-800">
              비밀번호 찾기
            </Link>
          ) : (
            <span>비밀번호를 잊었다면 선생님께 초기화를 요청하세요</span>
          )}
          {tab === "email" ? (
            <Link href="/signup" className="font-semibold text-brand-700">
              회원가입
            </Link>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
