"use client";

import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Input, Label, cn } from "@/components/ui";
import { chooseRoleAndGo, createAcademy, joinAcademy } from "@/server/onboarding";
import { BirthYearAndGuardian, TermsChecks } from "../(auth)/consent-fields";

export function RolePicker({ initialRole }: { initialRole: "teacher" | "student" | null }) {
  const [role, setRole] = useState<"teacher" | "student" | null>(initialRole);
  return (
    <ActionForm action={chooseRoleAndGo} className="mt-6 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {(
          [
            ["teacher", "👩‍🏫 선생님"],
            ["student", "🧑‍🎓 학생"],
          ] as const
        ).map(([k, label]) => (
          <label
            key={k}
            className={cn(
              "cursor-pointer rounded-xl border p-4 text-center font-semibold",
              role === k ? "border-brand-500 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-700",
            )}
          >
            <input type="radio" name="role" value={k} className="sr-only" checked={role === k} onChange={() => setRole(k)} required />
            {label}
          </label>
        ))}
      </div>
      {role === "student" ? <BirthYearAndGuardian /> : null}
      <TermsChecks />
      <SubmitButton size="lg" className="w-full" disabled={!role}>
        계속하기
      </SubmitButton>
    </ActionForm>
  );
}

export function AcademySetup({ userName }: { userName: string }) {
  const [mode, setMode] = useState<"academy" | "solo" | "join">("academy");
  return (
    <div className="mt-6">
      <div className="grid grid-cols-3 gap-2 text-sm font-semibold">
        {(
          [
            ["academy", "🏫 학원 만들기"],
            ["solo", "👤 과외 (1인)"],
            ["join", "🔑 코드로 참여"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setMode(k)}
            className={cn(
              "rounded-lg border px-2 py-3",
              mode === k ? "border-brand-500 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-600",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "join" ? (
        <ActionForm action={joinAcademy} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="code">학원 코드 (6자리)</Label>
            <Input id="code" name="code" required maxLength={6} className="uppercase tracking-[0.3em]" placeholder="ABC234" />
            <p className="mt-1 text-xs text-slate-500">원장님 화면의 [학원 설정]에서 확인할 수 있어요.</p>
          </div>
          <SubmitButton size="lg" className="w-full">
            참여하기
          </SubmitButton>
        </ActionForm>
      ) : (
        <ActionForm action={createAcademy} className="mt-6 space-y-4">
          <input type="hidden" name="kind" value={mode} />
          <div>
            <Label htmlFor="name">{mode === "solo" ? "수업 이름 (시험지 상단에 표시)" : "학원 이름"}</Label>
            <Input
              id="name"
              name="name"
              maxLength={40}
              required={mode === "academy"}
              defaultValue={mode === "solo" ? `${userName} 선생님 영어` : ""}
              key={mode}
              placeholder={mode === "solo" ? "" : "예: 한빛영어학원"}
            />
          </div>
          <SubmitButton size="lg" className="w-full">
            {mode === "solo" ? "과외 공간 만들기" : "학원 만들기"}
          </SubmitButton>
        </ActionForm>
      )}
    </div>
  );
}
