"use client";

import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Card, Input, Label, Select, cn } from "@/components/ui";
import { DIFFICULTY_LABELS, QUESTION_GROUPS, QUESTION_TYPES } from "@/lib/question-types";
import { GRADES } from "@/lib/types";
import { autoGenerate, generateMockExam } from "@/server/worksheet-actions";

type TB = { id: string; title: string; grade: string; publisher: string; units: { id: string; title: string }[] };
type GP = { id: string; name: string; children: { id: string; name: string }[] };

const SCOPES = [
  ["mock", "📘 모의고사 유형별"],
  ["naesin", "🏫 교과서 단원 (내신)"],
  ["grammar", "🔧 문법 단원"],
  ["exam", "⏱ 실전 모의고사"],
] as const;

export function GenerateForm({
  textbooks,
  grammar,
  classes,
  initialScope,
}: {
  textbooks: TB[];
  grammar: GP[];
  classes: { id: string; name: string }[];
  initialScope: string;
}) {
  const [scope, setScope] = useState(initialScope);
  const [types, setTypes] = useState<string[]>([]);
  const [tb, setTb] = useState(textbooks[0]?.id ?? "");
  const toggleGroup = (g: string) => {
    const codes = QUESTION_TYPES.filter((t) => t.group === g).map((t) => t.code);
    const allOn = codes.every((c) => types.includes(c));
    setTypes(allOn ? types.filter((t) => !codes.includes(t)) : [...new Set([...types, ...codes])]);
  };

  const common = (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>학년 (선택하지 않으면 전체)</Label>
          <div className="flex flex-wrap gap-1.5">
            {GRADES.map((g) => (
              <label key={g} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800">
                <input type="checkbox" name="grade" value={g} className="sr-only" />
                {g}
              </label>
            ))}
          </div>
        </div>
        <div>
          <Label>중복 방지</Label>
          <Select name="excludeClass" defaultValue="">
            <option value="">사용 안 함</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}에 이미 낸 문제 제외
              </option>
            ))}
          </Select>
        </div>
      </div>
    </>
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SCOPES.map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setScope(k)}
            className={cn(
              "rounded-xl border px-3 py-3 text-sm font-semibold",
              scope === k ? "border-brand-500 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-600",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {scope === "exam" ? (
        <Card className="p-5">
          <ActionForm action={generateMockExam} className="space-y-5">
            <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
              수능·모의고사 독해 18~45번(28문항, 63점) 순서와 배점 그대로 구성합니다. 41~42번, 43~45번은 장문 세트로 들어가요. 문제가 부족한 번호는 빠진 채로 만들어지고 알려 드려요.
            </p>
            <div>
              <Label htmlFor="title">시험지 제목</Label>
              <Input id="title" name="title" defaultValue="실전 모의고사 (독해)" />
            </div>
            {common}
            <SubmitButton size="lg" pendingText="구성하는 중…">
              실전 모의고사 만들기
            </SubmitButton>
          </ActionForm>
        </Card>
      ) : (
        <Card className="p-5">
          <ActionForm action={autoGenerate} className="space-y-6">
            <input type="hidden" name="scope" value={scope} />
            <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
              <div>
                <Label htmlFor="title">시험지 제목</Label>
                <Input id="title" name="title" placeholder="예: 고2 A반 3월 2주차 빈칸 집중" />
              </div>
              <div>
                <Label htmlFor="count">문항 수</Label>
                <Input id="count" name="count" type="number" min={1} max={60} defaultValue={scope === "grammar" ? 15 : 20} />
              </div>
            </div>

            {scope === "naesin" ? (
              <div>
                <Label>교과서</Label>
                <Select value={tb} onChange={(e) => setTb(e.target.value)} className="mb-3 max-w-md">
                  {textbooks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.grade} · {t.title} ({t.publisher})
                    </option>
                  ))}
                </Select>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {textbooks
                    .find((t) => t.id === tb)
                    ?.units.map((u) => (
                      <label key={u.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                        <input type="checkbox" name="unit" value={u.id} />
                        {u.title}
                      </label>
                    ))}
                </div>
                <p className="mt-2 text-xs text-slate-500">단원 본문으로 만든 변형 문제(빈칸·어법·순서·서술형 등)가 출제됩니다. 원하는 교과서가 없다면 운영자에게 등록을 요청하거나 [문제 만들기]에서 본문을 넣어 직접 만들 수 있어요.</p>
              </div>
            ) : null}

            {scope === "grammar" ? (
              <div>
                <Label>문법 단원</Label>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {grammar.map((g) => (
                    <div key={g.id} className="rounded-lg border border-slate-200 p-3">
                      <label className="flex items-center gap-2 text-sm font-semibold">
                        <input type="checkbox" name="grammar" value={g.id} />
                        {g.name}
                      </label>
                      {g.children.map((c) => (
                        <label key={c.id} className="ml-5 mt-1 flex items-center gap-2 text-sm text-slate-600">
                          <input type="checkbox" name="grammar" value={c.id} />
                          {c.name}
                        </label>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <Label>{scope === "mock" ? "유형 (필수)" : "유형 (선택하지 않으면 전체)"}</Label>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {QUESTION_GROUPS.filter((g) => g !== "어휘" && (scope !== "mock" || g !== "문법")).map((g) => (
                  <div key={g} className="rounded-lg border border-slate-200 p-3">
                    <button type="button" onClick={() => toggleGroup(g)} className="mb-1 text-sm font-bold text-slate-800 hover:text-brand-700">
                      {g} <span className="text-xs font-normal text-slate-400">전체</span>
                    </button>
                    {QUESTION_TYPES.filter((t) => t.group === g).map((t) => (
                      <label key={t.code} className="flex items-center gap-2 py-0.5 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          name="types"
                          value={t.code}
                          checked={types.includes(t.code)}
                          onChange={(e) => setTypes(e.target.checked ? [...types, t.code] : types.filter((x) => x !== t.code))}
                        />
                        {t.label}
                        {t.mockNo ? <span className="text-xs text-slate-400">{t.mockNo}번</span> : null}
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label>난이도 (선택하지 않으면 전체)</Label>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5].map((d) => (
                  <label key={d} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800">
                    <input type="checkbox" name="difficulty" value={d} className="sr-only" />
                    {DIFFICULTY_LABELS[d]}
                  </label>
                ))}
              </div>
            </div>

            {common}

            <div>
              <Label>문제 출처</Label>
              <Select name="source" defaultValue="all" className="max-w-xs">
                <option value="all">공용 + 우리 학원</option>
                <option value="public">공용 문제만</option>
                <option value="academy">우리 학원 문제만</option>
              </Select>
            </div>

            <SubmitButton size="lg" pendingText="문제를 고르는 중…">
              시험지 만들기
            </SubmitButton>
          </ActionForm>
        </Card>
      )}
    </div>
  );
}
