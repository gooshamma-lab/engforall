import type { Metadata } from "next";
import Link from "next/link";
import { getStudentContext } from "@/lib/session";
import { DIFFICULTY_LABELS, QUESTION_GROUPS, QUESTION_TYPES } from "@/lib/question-types";
import { spOne } from "@/lib/search-params";
import { typeStats } from "@/server/analytics";
import { startPractice } from "@/server/student-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Alert, Card, Select } from "@/components/ui";

export const metadata: Metadata = { title: "자습" };

const PRESETS: Record<string, { label: string; desc: string; category: string }> = {
  mock: { label: "모의고사 유형", desc: "수능·모의고사 독해 유형", category: "mock" },
  naesin: { label: "내신", desc: "교과서 본문·서술형", category: "naesin" },
  grammar: { label: "문법", desc: "어법 선택·오류 찾기", category: "grammar" },
};

export default async function PracticePage({ searchParams }: PageProps<"/s/practice">) {
  const ctx = await getStudentContext();
  const sp = await searchParams;
  if (!ctx.selfStudyAllowed) return <Alert tone="amber">학원에서 자습 기능을 꺼 두었어요. 선생님이 내 준 숙제를 풀어 주세요.</Alert>;
  const preset = spOne(sp, "preset") ?? "mock";
  const stats = await typeStats(ctx.user.id);
  const weak = stats.filter((s) => s.total >= 3 && s.rate < 60).sort((a, b) => a.rate - b.rate).slice(0, 4);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 md:text-2xl">자습</h1>
        <p className="mt-1 text-sm text-slate-500">원하는 유형을 골라 바로 풀어요. 푼 만큼 포인트가 쌓여요.</p>
      </div>

      {weak.length ? (
        <Card className="p-5">
          <h2 className="text-[15px] font-bold text-slate-900">🎯 약점 유형 집중</h2>
          <p className="mt-1 text-sm text-slate-500">정답률이 낮은 유형을 10문제씩 연습해요.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {weak.map((w) => (
              <ActionForm key={w.type} action={startPractice}>
                <input type="hidden" name="type" value={w.type} />
                <input type="hidden" name="count" value="10" />
                <input type="hidden" name="fresh" value="on" />
                <SubmitButton variant="outline" className="w-full justify-between">
                  <span>{w.label}</span>
                  <span className="text-xs font-normal text-red-600">정답률 {Math.round(w.rate)}%</span>
                </SubmitButton>
              </ActionForm>
            ))}
          </div>
        </Card>
      ) : null}

      <Link href="/s/vocab" className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-brand-300">
        <span className="text-2xl" aria-hidden>
          🔤
        </span>
        <span className="flex-1">
          <span className="block text-[15px] font-bold text-slate-900">단어장</span>
          <span className="block text-sm text-slate-500">카드로 외우고 단어 시험 보기</span>
        </span>
        <span className="text-slate-400">→</span>
      </Link>

      <Card className="p-5">
        <h2 className="text-[15px] font-bold text-slate-900">직접 고르기</h2>
        <ActionForm action={startPractice} className="mt-4 space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-700">분야</legend>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(PRESETS).map(([k, p]) => (
                <label key={k} className="cursor-pointer rounded-xl border border-slate-200 p-3 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                  <input type="radio" name="category" value={p.category} defaultChecked={preset === k} className="sr-only" />
                  <span className="block text-sm font-bold text-slate-900">{p.label}</span>
                  <span className="block text-xs text-slate-500">{p.desc}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <details>
            <summary className="cursor-pointer text-sm font-semibold text-slate-700">유형 골라서 풀기 (선택)</summary>
            <p className="mt-1 text-xs text-slate-500">유형을 고르면 위 분야 대신 고른 유형만 나와요.</p>
            <div className="mt-3 space-y-3">
              {QUESTION_GROUPS.map((g) => {
                const ts = QUESTION_TYPES.filter((t) => t.group === g && t.category !== "vocab");
                if (!ts.length) return null;
                return (
                  <div key={g}>
                    <div className="mb-1 text-xs font-bold text-slate-500">{g}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {ts.map((t) => (
                        <label key={t.code} className="cursor-pointer">
                          <input type="checkbox" name="type" value={t.code} className="peer sr-only" />
                          <span className="inline-block rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-700 peer-checked:border-brand-500 peer-checked:bg-brand-600 peer-checked:text-white">
                            {t.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </details>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-700">난이도</legend>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5].map((d) => (
                <label key={d} className="cursor-pointer">
                  <input type="checkbox" name="d" value={d} className="peer sr-only" />
                  <span className="inline-block rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-700 peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white">
                    {DIFFICULTY_LABELS[d]}
                  </span>
                </label>
              ))}
              <span className="self-center text-xs text-slate-400">안 고르면 전체</span>
            </div>
          </fieldset>

          <div className="flex flex-wrap items-end gap-4">
            <label className="text-sm font-semibold text-slate-700">
              문제 수
              <Select name="count" defaultValue="10" className="mt-1 w-28">
                {[5, 10, 15, 20, 30].map((n) => (
                  <option key={n} value={n}>
                    {n}문제
                  </option>
                ))}
              </Select>
            </label>
            <label className="flex items-center gap-2 pb-2 text-sm text-slate-700">
              <input type="checkbox" name="fresh" defaultChecked className="accent-brand-600" /> 안 푼 문제 먼저
            </label>
          </div>
          <SubmitButton size="lg" className="w-full" pendingText="문제 고르는 중…">
            ✏️ 풀기 시작
          </SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}
