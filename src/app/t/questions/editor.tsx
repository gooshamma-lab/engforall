"use client";

import { useMemo, useRef, useState } from "react";
import { saveQuestionAction } from "@/server/question-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Alert, Field, Input, Select, Textarea, cn } from "@/components/ui";
import { QuestionBody } from "@/components/question/question-view";
import { CHOICE_MARKS, DIFFICULTY_LABELS, TYPE_MAP } from "@/lib/question-types";
import { checkDraft, type GenDraft } from "@/lib/question-check";
import { GRADES, type QuestionAnswer, type QuestionContent } from "@/lib/types";
import { parseWordLines } from "@/lib/vocab";

export type EditorInitial = {
  id?: string;
  type: string;
  difficulty: number;
  grade: string;
  textbookUnitId: string;
  grammarPointId: string;
  passage: string;
  translation: string;
  content: QuestionContent;
  answer: QuestionAnswer | null;
  rationale: string;
  vocab: string;
  status?: string;
};

type Opt = { value: string; label: string; group?: string };

const TOOLS: { label: string; title: string; wrap?: [string, string]; insert?: string; auto?: "u" | "pos" | "n" }[] = [
  { label: "밑줄", title: "선택한 부분에 밑줄", wrap: ["<u>", "</u>"] },
  { label: "①밑줄", title: "번호 밑줄 (다음 번호 자동)", auto: "u" },
  { label: "빈칸", title: "빈칸", insert: "<blank>" },
  { label: "(A)빈칸", title: "(A) 빈칸", insert: "<blankA>" },
  { label: "(B)빈칸", title: "(B) 빈칸", insert: "<blankB>" },
  { label: "( ① )", title: "문장 삽입 위치 (다음 번호 자동)", auto: "pos" },
  { label: "① 문장", title: "무관한 문장 번호 (다음 번호 자동)", auto: "n" },
  { label: "굵게", title: "굵게", wrap: ["<b>", "</b>"] },
];

function nextNo(text: string, tag: string) {
  for (let i = 1; i <= 5; i++) if (!text.includes(`<${tag}${i}>`)) return i;
  return 5;
}

function lines(s: string) {
  return s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
}

export function QuestionEditor({ initial, types, units, grammar }: { initial: EditorInitial; types: Opt[]; units: Opt[]; grammar: Opt[] }) {
  const [type, setType] = useState(initial.type);
  const def = TYPE_MAP[type];
  const [difficulty, setDifficulty] = useState(initial.difficulty);
  const [grade, setGrade] = useState(initial.grade);
  const [unitId, setUnitId] = useState(initial.textbookUnitId);
  const [gpId, setGpId] = useState(initial.grammarPointId);
  const [passage, setPassage] = useState(initial.passage);
  const [translation, setTranslation] = useState(initial.translation);
  const [instruction, setInstruction] = useState(initial.content.instruction || def?.instruction || "");
  const [givenLabel, setGivenLabel] = useState(initial.content.given?.label ?? "");
  const [given, setGiven] = useState(initial.content.given?.text ?? "");
  const [givenBottom, setGivenBottom] = useState(initial.content.givenPosition === "bottom");
  const [parts, setParts] = useState<string[]>(() => ["A", "B", "C"].map((l) => initial.content.orderParts?.find((p) => p.label === l)?.text ?? ""));
  const [choices, setChoices] = useState<string[]>(() => Array.from({ length: 5 }, (_, i) => initial.content.choices?.[i] ?? ""));
  const [correct, setCorrect] = useState(initial.answer?.type === "choice" ? initial.answer.value : 0);
  const [blankAnswers, setBlankAnswers] = useState(initial.answer?.type === "text" ? initial.answer.values.map((v) => v.join(" / ")).join("\n") : "");
  const [blankLabels, setBlankLabels] = useState(initial.content.blankLabels?.join(", ") ?? "");
  const [wordBank, setWordBank] = useState(initial.content.wordBank?.join(" / ") ?? "");
  const [conditions, setConditions] = useState(initial.content.conditions?.join("\n") ?? "");
  const [model, setModel] = useState(initial.answer?.type === "essay" ? initial.answer.model : "");
  const [rubric, setRubric] = useState(initial.answer?.type === "essay" ? initial.answer.rubric : "");
  const [keywords, setKeywords] = useState(initial.answer?.type === "essay" ? (initial.answer.keywords ?? []).join(", ") : "");
  const [rationale, setRationale] = useState(initial.rationale);
  const [vocab, setVocab] = useState(initial.vocab);
  const ta = useRef<HTMLTextAreaElement>(null);

  function changeType(t: string) {
    const old = TYPE_MAP[type];
    if (!instruction || instruction === old?.instruction) setInstruction(TYPE_MAP[t]?.instruction ?? "");
    setType(t);
  }

  function tool(t: (typeof TOOLS)[number]) {
    const el = ta.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    let open = "";
    let close = "";
    if (t.wrap) [open, close] = t.wrap;
    else if (t.insert) open = t.insert;
    else if (t.auto === "u") {
      const n = nextNo(value, "u");
      [open, close] = [`<u${n}>`, `</u${n}>`];
    } else if (t.auto === "pos") open = `<pos${nextNo(value, "pos")}>`;
    else if (t.auto === "n") open = `<n${nextNo(value, "n")}>`;
    const next = value.slice(0, s) + open + value.slice(s, e) + close + value.slice(e);
    setPassage(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + open.length, e + open.length);
    });
  }

  const draft: GenDraft = useMemo(() => {
    const content: QuestionContent = { instruction: instruction.trim() };
    if (given.trim()) content.given = { label: givenLabel.trim() || undefined, text: given.trim() };
    if (given.trim() && givenBottom) content.givenPosition = "bottom";
    if (type === "order") content.orderParts = ["A", "B", "C"].map((l, i) => ({ label: l, text: parts[i].trim() })).filter((p) => p.text);
    if (def?.format === "mcq") content.choices = choices.map((c) => c.trim());
    if (blankLabels.trim()) content.blankLabels = blankLabels.split(",").map((x) => x.trim()).filter(Boolean);
    if (wordBank.trim()) content.wordBank = wordBank.split("/").map((x) => x.trim()).filter(Boolean);
    if (conditions.trim()) content.conditions = lines(conditions);
    if (initial.content.chart) content.chart = initial.content.chart;
    if (initial.content.table) content.table = initial.content.table;
    if (initial.content.imageUrl) content.imageUrl = initial.content.imageUrl;
    let answer: QuestionAnswer;
    if (def?.format === "mcq") answer = { type: "choice", value: correct };
    else if (def?.format === "short") answer = { type: "text", values: lines(blankAnswers).map((l) => l.split("/").map((x) => x.trim()).filter(Boolean)) };
    else answer = { type: "essay", model: model.trim(), rubric: rubric.trim(), keywords: keywords.split(",").map((x) => x.trim()).filter(Boolean) };
    const vocabList = parseWordLines(vocab).map((w) => ({ word: w.word, meaning: w.meaning }));
    const d: GenDraft = {
      passage: passage.trim() ? { body: passage.trim(), translation: translation.trim() || undefined } : null,
      content,
      answer,
      explanation: { rationale: rationale.trim(), vocab: vocabList.length ? vocabList : undefined, translation: !passage.trim() && translation.trim() ? translation.trim() : undefined },
      issues: [],
    };
    d.issues = def ? checkDraft(type, d) : ["유형을 골라 주세요."];
    return d;
  }, [instruction, given, givenLabel, givenBottom, type, parts, def, choices, blankLabels, wordBank, conditions, initial.content, correct, blankAnswers, model, rubric, keywords, vocab, passage, translation, rationale]);

  const payload = JSON.stringify({ id: initial.id, type, difficulty, grade, textbookUnitId: unitId, grammarPointId: gpId, draft });
  const fmt = def?.format;
  const showGiven = ["order", "insertion", "summary", "cond_writing", "summary_write"].includes(type) || !!given;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <ActionForm action={saveQuestionAction} className="space-y-5">
        <input type="hidden" name="payload" value={payload} />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="유형">
            <Select value={type} onChange={(e) => changeType(e.target.value)}>
              {[...new Set(types.map((t) => t.group))].map((g) => (
                <optgroup key={g} label={g}>
                  {types
                    .filter((t) => t.group === g)
                    .map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                </optgroup>
              ))}
            </Select>
          </Field>
          <Field label="난이도">
            <Select value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((d) => (
                <option key={d} value={d}>
                  {DIFFICULTY_LABELS[d]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="학년">
            <Select value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="">-</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="교과서 단원 (내신)">
            <Select value={unitId} onChange={(e) => setUnitId(e.target.value)}>
              <option value="">없음</option>
              {units.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="문법 단원">
            <Select value={gpId} onChange={(e) => setGpId(e.target.value)}>
              <option value="">없음</option>
              {grammar.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="발문">
          <Input value={instruction} onChange={(e) => setInstruction(e.target.value)} />
        </Field>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-1">
            <span className="mr-1 text-sm font-semibold text-slate-700">지문</span>
            {TOOLS.map((t) => (
              <button key={t.label} type="button" title={t.title} onClick={() => tool(t)} className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                {t.label}
              </button>
            ))}
          </div>
          <Textarea ref={ta} rows={9} value={passage} onChange={(e) => setPassage(e.target.value)} className="font-passage text-[15px]" placeholder="영어 지문. 단어를 드래그해 선택한 뒤 위 버튼으로 밑줄·빈칸을 넣어요. 빈 줄은 문단 나눔." />
        </div>

        {type === "order" ? (
          <div className="space-y-2">
            {["A", "B", "C"].map((l, i) => (
              <Field key={l} label={`(${l})`}>
                <Textarea rows={3} value={parts[i]} onChange={(e) => setParts(parts.map((p, j) => (j === i ? e.target.value : p)))} className="font-passage" />
              </Field>
            ))}
          </div>
        ) : null}

        {showGiven ? (
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
              <Input value={givenLabel} onChange={(e) => setGivenLabel(e.target.value)} placeholder="박스 제목 (예: 보기)" />
              <Textarea rows={2} value={given} onChange={(e) => setGiven(e.target.value)} className="font-passage" placeholder="주어진 문장·요약문·우리말 등 (박스 안 내용)" />
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
              <input type="checkbox" checked={givenBottom} onChange={(e) => setGivenBottom(e.target.checked)} className="accent-brand-600" /> 지문 아래에 두기 (요약문)
            </label>
          </div>
        ) : (
          <button type="button" onClick={() => setGiven(" ")} className="text-sm font-semibold text-brand-700">
            + 박스(보기·주어진 문장) 추가
          </button>
        )}

        {fmt === "mcq" ? (
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-semibold text-slate-700">선택지 · 정답 표시</legend>
            {choices.map((c, i) => (
              <div key={i} className="flex items-center gap-2">
                <label className={cn("flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border text-sm font-bold", correct === i + 1 ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 text-slate-500")}>
                  <input type="radio" name="correct-ui" className="sr-only" checked={correct === i + 1} onChange={() => setCorrect(i + 1)} />
                  {CHOICE_MARKS[i]}
                </label>
                <Input value={c} onChange={(e) => setChoices(choices.map((x, j) => (j === i ? e.target.value : x)))} />
              </div>
            ))}
          </fieldset>
        ) : null}

        {fmt === "short" ? (
          <div className="space-y-3">
            <Field label="정답 (칸마다 한 줄, 인정 답안은 / 로 구분)" hint="예) 2행 칸이면: ② / 2  ⏎  improving">
              <Textarea rows={3} value={blankAnswers} onChange={(e) => setBlankAnswers(e.target.value)} className="font-passage" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="칸 이름 (선택)" hint="예: (A), (B)">
                <Input value={blankLabels} onChange={(e) => setBlankLabels(e.target.value)} />
              </Field>
              <Field label="배열할 단어 (단어 배열 문제)" hint="/ 로 구분">
                <div className="flex gap-1">
                  <Input value={wordBank} onChange={(e) => setWordBank(e.target.value)} />
                  <button
                    type="button"
                    className="shrink-0 rounded-lg border border-slate-200 px-2 text-xs font-semibold text-slate-600"
                    onClick={() => {
                      const ws = (lines(blankAnswers)[0]?.split("/")[0] ?? "").replace(/[.?!]$/, "").split(/\s+/).filter(Boolean);
                      for (let k = ws.length - 1; k > 0; k--) {
                        const j = Math.floor(Math.random() * (k + 1));
                        [ws[k], ws[j]] = [ws[j], ws[k]];
                      }
                      setWordBank(ws.join(" / "));
                    }}
                  >
                    정답에서 섞기
                  </button>
                </div>
              </Field>
            </div>
          </div>
        ) : null}

        {fmt === "essay" ? (
          <div className="space-y-3">
            <Field label="조건 (한 줄에 하나)">
              <Textarea rows={3} value={conditions} onChange={(e) => setConditions(e.target.value)} />
            </Field>
            <Field label="모범 답안">
              <Textarea rows={2} value={model} onChange={(e) => setModel(e.target.value)} className="font-passage" />
            </Field>
            <Field label="채점 기준" hint="예: 조건 1 미충족 -1점, 철자 오류 1개당 -0.5점">
              <Textarea rows={2} value={rubric} onChange={(e) => setRubric(e.target.value)} />
            </Field>
            <Field label="핵심 표현 (쉼표로 구분, AI 없을 때 채점에 사용)">
              <Input value={keywords} onChange={(e) => setKeywords(e.target.value)} />
            </Field>
          </div>
        ) : null}

        <Field label="해설 (정답 근거)">
          <Textarea rows={4} value={rationale} onChange={(e) => setRationale(e.target.value)} />
        </Field>
        <Field label="해석">
          <Textarea rows={4} value={translation} onChange={(e) => setTranslation(e.target.value)} />
        </Field>
        <Field label="어휘 (한 줄에 '단어 - 뜻')">
          <Textarea rows={3} value={vocab} onChange={(e) => setVocab(e.target.value)} className="font-mono text-sm" />
        </Field>

        {draft.issues.length ? (
          <Alert tone="amber">
            <ul className="list-disc pl-4">
              {draft.issues.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Alert>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <SubmitButton disabled={draft.issues.length > 0}>{initial.id ? (initial.status === "pending" ? "저장하고 승인" : "저장") : "등록"}</SubmitButton>
          {!initial.id ? (
            <SubmitButton name="next" value="more" variant="outline" disabled={draft.issues.length > 0}>
              등록하고 하나 더
            </SubmitButton>
          ) : null}
        </div>
      </ActionForm>

      <div className="xl:sticky xl:top-4 xl:self-start">
        <div className="mb-2 text-sm font-semibold text-slate-500">미리보기</div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <QuestionBody q={{ id: "preview", type, format: fmt ?? "mcq", content: draft.content }} passage={draft.passage ? { id: "p", body: draft.passage.body } : null} />
        </div>
      </div>
    </div>
  );
}
