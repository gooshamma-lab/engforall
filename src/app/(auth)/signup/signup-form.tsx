"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button, Card, Input, Label, cn } from "@/components/ui";
import { SocialButtons } from "../social-buttons";
import { BirthYearAndGuardian, TermsChecks } from "../consent-fields";
import { chooseRole } from "@/server/onboarding";

type Role = "teacher" | "student";

export function SignupForm({ providers, initialRole }: { providers: string[]; initialRole: Role | null }) {
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(initialRole);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!role) {
    return (
      <Card className="w-full max-w-[480px] p-6 md:p-8">
        <h1 className="text-2xl font-bold text-slate-900">어떤 분이신가요?</h1>
        <p className="mt-1 text-sm text-slate-500">학원에서 아이디를 받은 학생은 가입 없이 바로 로그인하면 돼요.</p>
        <div className="mt-6 grid gap-3">
          {(
            [
              ["teacher", "👩‍🏫", "선생님", "학원 원장·강사, 과외 선생님. 시험지를 만들고 반을 관리해요."],
              ["student", "🧑‍🎓", "학생 (혼자 공부)", "학원 없이 스스로 유형별 문제를 풀고 실력을 분석해요."],
            ] as const
          ).map(([k, icon, title, desc]) => (
            <button
              key={k}
              onClick={() => setRole(k)}
              className="flex items-start gap-4 rounded-xl border border-slate-200 p-4 text-left transition hover:border-brand-400 hover:bg-brand-50/40"
            >
              <span className="text-3xl">{icon}</span>
              <span>
                <span className="block font-bold text-slate-900">{title}</span>
                <span className="mt-0.5 block text-sm text-slate-500">{desc}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">
          이미 계정이 있나요?{" "}
          <Link href="/login" className="font-semibold text-brand-700">
            로그인
          </Link>
        </p>
      </Card>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password"));
    if (password !== String(fd.get("password2"))) {
      setMsg("비밀번호 확인이 일치하지 않아요.");
      return;
    }
    setBusy(true);
    setMsg(null);
    const birthYear = fd.get("birthYear") ? Number(fd.get("birthYear")) : undefined;
    const res = await authClient.signUp.email({
      name: String(fd.get("name")).trim(),
      email: String(fd.get("email")).trim(),
      password,
      birthYear,
      guardianConsent: fd.get("guardianConsent") === "1",
      marketingConsent: fd.get("marketing") === "1",
    });
    if (res.error) {
      setBusy(false);
      setMsg(
        /already|exist/i.test(res.error.message ?? "")
          ? "이미 가입된 이메일이에요. 로그인해 주세요."
          : /password/i.test(res.error.message ?? "")
            ? "비밀번호는 8자 이상으로 정해 주세요."
            : (res.error.message ?? "가입에 실패했어요."),
      );
      return;
    }
    const fd2 = new FormData();
    fd2.set("role", role!);
    fd2.set("terms", "1");
    fd2.set("privacy", "1");
    if (birthYear) fd2.set("birthYear", String(birthYear));
    if (fd.get("guardianConsent") === "1") fd2.set("guardianConsent", "1");
    if (fd.get("marketing") === "1") fd2.set("marketing", "1");
    const r = await chooseRole(null, fd2);
    setBusy(false);
    if (r?.error) {
      setMsg(r.error);
      return;
    }
    router.replace(role === "teacher" ? "/onboarding" : "/s");
    router.refresh();
  }

  return (
    <Card className="w-full max-w-[460px] p-6 md:p-8">
      <button onClick={() => setRole(null)} className="text-sm text-slate-500 hover:text-slate-800">
        ← 다시 선택
      </button>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">{role === "teacher" ? "선생님 회원가입" : "학생 회원가입"}</h1>
      <div className="mt-6">
        <SocialButtons providers={providers} callbackURL={`/onboarding?role=${role}`} />
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">이름</Label>
            <Input id="name" name="name" required maxLength={30} placeholder={role === "teacher" ? "홍길동" : "김민수"} />
          </div>
          <div>
            <Label htmlFor="email">이메일</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="password">비밀번호</Label>
              <Input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" placeholder="8자 이상" />
            </div>
            <div>
              <Label htmlFor="password2">비밀번호 확인</Label>
              <Input id="password2" name="password2" type="password" minLength={8} required autoComplete="new-password" />
            </div>
          </div>
          {role === "student" ? <BirthYearAndGuardian /> : null}
          <TermsChecks />
          {msg ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{msg}</p> : null}
          <Button type="submit" size="lg" className={cn("w-full")} disabled={busy}>
            {busy ? "가입 중…" : "가입하기"}
          </Button>
        </form>
      </div>
    </Card>
  );
}
