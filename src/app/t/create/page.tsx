import type { Metadata } from "next";
import { and, asc, eq, isNotNull, or } from "drizzle-orm";
import { db } from "@/db";
import { passages, textbookUnits, textbooks } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { DIFFICULTY_LABELS, QUESTION_GROUPS, TYPE_MAP } from "@/lib/question-types";
import { GRADES } from "@/lib/types";
import { spOne } from "@/lib/search-params";
import { AI_TYPES } from "@/server/ai/generate";
import { aiAvailable } from "@/server/ai/provider";
import { AI_DAILY_LIMIT, aiJobsToday } from "@/server/question-save";
import { generateAction } from "@/server/ai-actions";
import { getGrammarTree } from "@/server/curriculum";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Alert, Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { CreateTabs } from "./tabs";

// AI 생성·검수는 1~3분 걸릴 수 있다
export const maxDuration = 300;
export const metadata: Metadata = { title: "문제 만들기" };

export default async function CreatePage({ searchParams }: PageProps<"/t/create">) {
  const ctx = await getTeacherContext();
  const sp = await searchParams;
  const presetType = spOne(sp, "type");
  const presetMode = spOne(sp, "mode") ?? "new";
  const presetPassage = spOne(sp, "passage");
  const [grammar, used, units] = await Promise.all([
    getGrammarTree(),
    aiJobsToday(ctx.user.id),
    db
      .select({ id: passages.id, title: passages.title, unit: textbookUnits.title, unitOrder: textbookUnits.order, book: textbooks.title, grade: textbooks.grade })
      .from(passages)
      .innerJoin(textbookUnits, eq(textbookUnits.id, passages.textbookUnitId))
      .innerJoin(textbooks, eq(textbooks.id, textbookUnits.textbookId))
      .where(and(isNotNull(passages.textbookUnitId), or(eq(passages.scope, "public"), eq(passages.academyId, ctx.academy.id))))
      .orderBy(asc(textbooks.grade), asc(textbooks.title), asc(textbookUnits.order)),
  ]);
  const ready = aiAvailable();
  const groups = QUESTION_GROUPS.filter((g, i, a) => a.indexOf(g) === i)
    .map((g) => ({ g, types: AI_TYPES.filter((c) => TYPE_MAP[c].group === g) }))
    .filter((x) => x.types.length);
  const books = [...new Set(units.map((u) => `${u.grade} ${u.book}`))];

  return (
    <div>
      <PageHeader title="문제 만들기" desc="AI가 만든 문제는 자동 검수를 거쳐 '승인 대기'에 들어가요. 확인하고 승인하면 우리 학원 문제은행에 추가돼요." />
      <CreateTabs active="ai" />
      {!ready ? (
        <Alert tone="amber" className="mb-6">
          AI 키가 아직 설정되지 않았어요. 운영자가 Google AI Studio에서 무료 Gemini API 키를 발급해 <code>GEMINI_API_KEY</code> 환경 변수에 넣으면 사용할 수 있어요. 그 전에도 ‘직접 등록’과 ‘붙여넣기·파일’로 문제를 넣을 수 있어요.
        </Alert>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Card className="p-5 md:p-6">
          <ActionForm action={generateAction} className="space-y-6">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-slate-700">만드는 방식</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    ["new", "새 지문 창작", "AI가 지문부터 새로 써요"],
                    ["text", "내 지문으로 변형", "가진 지문을 붙여 넣어요"],
                    ["unit", "교과서 본문 변형", "등록된 단원 본문으로"],
                  ] as const
                ).map(([v, t, d]) => (
                  <label key={v} className="cursor-pointer rounded-xl border border-slate-200 p-3 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                    <input type="radio" name="mode" value={v} defaultChecked={presetMode === v} className="sr-only" />
                    <span className="block text-sm font-bold text-slate-900">{t}</span>
                    <span className="block text-xs text-slate-500">{d}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="hidden [form:has(input[name=mode][value=text]:checked)_&]:block">
              <Field label="지문 붙여 넣기" hint="선생님이 가진 지문(수업 자료, 교과서 본문 등)을 붙여 넣으면 그 내용으로 선택한 유형의 문제를 만들어요. 학원 안에서만 쓰여요.">
                <Textarea name="sourceText" rows={8} className="font-passage" placeholder="영어 지문을 붙여 넣으세요" />
              </Field>
            </div>
            <div className="hidden [form:has(input[name=mode][value=unit]:checked)_&]:block">
              <Field label="교과서 본문">
                <Select name="passageId" defaultValue={presetPassage ?? ""}>
                  <option value="">단원 본문 고르기</option>
                  {books.map((b) => (
                    <optgroup key={b} label={b}>
                      {units
                        .filter((u) => `${u.grade} ${u.book}` === b)
                        .map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.unit}
                            {u.title ? ` · ${u.title}` : ""}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="유형">
                <Select name="type" defaultValue={presetType ?? "blank"} required>
                  {groups.map(({ g, types }) => (
                    <optgroup key={g} label={g}>
                      {types.map((c) => (
                        <option key={c} value={c}>
                          {TYPE_MAP[c].label}
                          {TYPE_MAP[c].mockNo ? ` (${TYPE_MAP[c].mockNo}번)` : ""}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </Field>
              <Field label="학년">
                <Select name="grade" defaultValue="고1">
                  <option value="">상관없음</option>
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-slate-700">난이도</legend>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((d) => (
                  <label key={d} className="cursor-pointer rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-600 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700">
                    <input type="radio" name="difficulty" value={d} defaultChecked={d === 3} className="sr-only" />
                    {DIFFICULTY_LABELS[d]}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
              <Field label="소재 (선택)" hint="예: 환경, 스포츠 심리, 인공지능 — 비우면 AI가 골라요">
                <Input name="topic" maxLength={100} />
              </Field>
              <Field label="문제 수">
                <Select name="count" defaultValue="3">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}문제
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <Field label="문법 단원 (선택)" hint="문법·어법 유형에서 특정 문법을 묻고 싶을 때">
              <Select name="grammarPointId" defaultValue="">
                <option value="">지정 안 함</option>
                {grammar.map((g) => (
                  <optgroup key={g.id} label={g.name}>
                    {g.children.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </Field>

            <SubmitButton size="lg" className="w-full" disabled={!ready} pendingText="AI가 문제를 만들고 검수하는 중… (30초~1분)">
              ✨ 문제 만들기
            </SubmitButton>
          </ActionForm>
        </Card>

        <div className="space-y-4">
          <Card className="p-5 text-sm text-slate-600">
            <h2 className="text-[15px] font-bold text-slate-900">이렇게 검수해요</h2>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4">
              <li>형식 검사: 선택지 5개, 밑줄·빈칸 표시, 정답 범위</li>
              <li>AI가 정답을 모르는 상태에서 직접 풀어 출제 정답과 비교</li>
              <li>선생님이 확인 후 승인 → 문제은행·시험지에 사용</li>
            </ol>
            <p className="mt-3 text-xs text-slate-500">AI 문제는 오류가 있을 수 있어요. 승인 전에 꼭 한 번 읽어 주세요.</p>
          </Card>
          <Card className="p-5 text-sm text-slate-600">
            오늘 사용: <b className="text-slate-900">{used}</b> / {AI_DAILY_LIMIT}회
          </Card>
        </div>
      </div>
    </div>
  );
}
