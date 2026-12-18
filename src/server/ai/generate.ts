import "server-only";
import { MOCK_A } from "@/db/seed/mock-a";
import { MOCK_B } from "@/db/seed/mock-b";
import { MOCK_C } from "@/db/seed/mock-c";
import { GRAMMAR_QUESTIONS } from "@/db/seed/grammar-q";
import { TEXTBOOK_QUESTIONS } from "@/db/seed/textbook-a";
import type { SeedQuestion } from "@/db/seed/types";
import { normalizeText } from "@/lib/grading";
import { CHOICE_MARKS, TYPE_MAP } from "@/lib/question-types";
import type { AiVerification, ChartSpec, Grade, QuestionAnswer, QuestionContent } from "@/lib/types";
import { requireAi } from "./provider";
import { checkDraft, type GenDraft } from "@/lib/question-check";

export type { GenDraft };

/** AI가 만들 수 있는 유형 (세트 장문·단어 시험 제외) */
export const AI_TYPES = Object.values(TYPE_MAP)
  .filter((t) => !["long_title", "long_vocab", "set_order", "set_reference", "set_content", "vocab_meaning", "vocab_spelling"].includes(t.code))
  .map((t) => t.code);

export type GenInput = {
  type: string;
  difficulty: number;
  grade?: Grade | null;
  count: number;
  /** 소재·주제 힌트 */
  topic?: string | null;
  /** 이 지문으로 문제 만들기 (교과서 본문·선생님 지문 변형) */
  sourcePassage?: string | null;
  /** 문법 단원 */
  grammarPoint?: string | null;
  /** 쌍둥이 원본 */
  twinOf?: { passage: string; content: QuestionContent; answer: QuestionAnswer } | null;
};


/** AI 응답 형식 (모든 유형 공통, 필요한 칸만 채움) */
type RawItem = {
  topicLabel?: string;
  passage?: string;
  passageTranslation?: string;
  orderParts?: { label: string; text: string }[];
  given?: string;
  givenLabel?: string;
  chart?: { title: string; unit?: string; categories: string[]; series: { name: string; values: number[] }[] };
  choices?: string[];
  answerChoice?: number;
  answerTexts?: string[][];
  blankLabels?: string[];
  wordBank?: string[];
  conditions?: string[];
  modelAnswer?: string;
  rubric?: string;
  keywords?: string[];
  rationale?: string;
  vocab?: { word: string; meaning: string }[];
};

const STR = { type: "string" };
const STR_ARR = { type: "array", items: STR };
const ITEM_SCHEMA = {
  type: "object",
  properties: {
    topicLabel: { type: "string", description: "지문 소재를 한국어 10자 이내로" },
    passage: { type: "string", description: "영어 지문 (마크업 포함)" },
    passageTranslation: { type: "string", description: "지문 전체의 자연스러운 한국어 해석" },
    orderParts: { type: "array", items: { type: "object", properties: { label: STR, text: STR }, required: ["label", "text"] } },
    given: STR,
    givenLabel: STR,
    chart: {
      type: "object",
      properties: {
        title: STR,
        unit: STR,
        categories: STR_ARR,
        series: { type: "array", items: { type: "object", properties: { name: STR, values: { type: "array", items: { type: "number" } } }, required: ["name", "values"] } },
      },
      required: ["title", "categories", "series"],
    },
    choices: STR_ARR,
    answerChoice: { type: "integer", description: "정답 번호 1~5" },
    answerTexts: { type: "array", items: STR_ARR, description: "칸마다 허용 답안 목록" },
    blankLabels: STR_ARR,
    wordBank: STR_ARR,
    conditions: STR_ARR,
    modelAnswer: STR,
    rubric: STR,
    keywords: STR_ARR,
    rationale: { type: "string", description: "한국어 해설: 정답 근거를 지문 문장을 인용해 설명, 매력적 오답이 왜 틀렸는지" },
    vocab: { type: "array", items: { type: "object", properties: { word: STR, meaning: STR }, required: ["word", "meaning"] } },
  },
  required: ["rationale"],
};

const SYSTEM = `너는 대한민국 고등학교 영어 모의고사·내신 문제를 20년 동안 출제해 온 전문 출제위원이다.
[원칙]
- 지문은 반드시 새로 창작한다. 실제 기출문제, 교과서, 출판물의 문장을 그대로 옮기지 않는다. (선생님이 준 지문을 변형하라는 요청일 때만 그 지문을 사용한다.)
- 정답은 오직 하나이며, 지문 근거로 명확히 설명할 수 있어야 한다. 오답은 그럴듯하지만 분명히 틀려야 한다.
- 실제 한국 시험지 문체와 형식을 따른다. 선택지 언어(영어/한국어)는 유형 설명을 따른다.
- 해설·해석·어휘 뜻은 자연스러운 한국어로 쓴다.
- 차별·폭력·정치적으로 민감한 소재, 실존 인물 비방은 피한다. 과학, 심리, 사회, 문화, 환경, 일상, 예술, 스포츠 등 교과 친화 소재를 쓴다.
[지문 마크업]
<u>…</u> 밑줄 / <u1>…</u1>~<u5>…</u5> ①~⑤ 번호 밑줄 / <ua>…</ua>~<ue>…</ue> (a)~(e) 밑줄 / <b>…</b> 굵게
<blank> 빈칸 / <blankA> <blankB> (A)(B) 빈칸 / <pickA>x / y</pickA> 네모 안 어법·어휘 선택
<pos1>~<pos5> 문장 삽입 위치 ( ① ) / <n1>~<n5> 무관한 문장 번호 ① / 빈 줄은 문단 나눔
선택지 안에서는 마크업을 쓰지 않는다 (요약문 선택지는 "(A) - (B)" 형태: "increase - decrease").`;

const DIFF_GUIDE: Record<number, string> = {
  1: "난이도 하: 중학생 수준. 지문 90~120단어, 쉬운 어휘와 짧은 문장, 정답 근거가 직접 드러남.",
  2: "난이도 중하: 고1 모의고사 쉬운 문항. 지문 120~150단어.",
  3: "난이도 중: 고2 모의고사 평균. 지문 140~170단어, 추상 개념 일부.",
  4: "난이도 중상: 고3 모의고사 수준. 지문 150~180단어, 추상적 논지와 복문, 매력적 오답 포함.",
  5: "난이도 상: 수능 킬러 수준. 지문 160~190단어, 고급 어휘와 추상적 논증, 선택지 간 미세한 차이.",
};

function seedExample(type: string): SeedQuestion | undefined {
  return [...MOCK_A, ...MOCK_B, ...MOCK_C, ...GRAMMAR_QUESTIONS, ...TEXTBOOK_QUESTIONS].find((q) => q.type === type && q.passage);
}

function exampleJson(q: SeedQuestion) {
  const raw: RawItem = {
    passage: q.passage?.body || q.content?.passage,
    orderParts: q.passage?.parts ?? q.content?.orderParts,
    given: q.content?.given?.text,
    givenLabel: q.content?.given?.label,
    chart: q.content?.chart,
    choices: q.content?.choices,
    blankLabels: q.content?.blankLabels,
    wordBank: q.content?.wordBank,
    conditions: q.content?.conditions,
    rationale: q.rationale,
    vocab: q.vocab,
  };
  if (q.answer.type === "choice") raw.answerChoice = q.answer.value;
  if (q.answer.type === "text") raw.answerTexts = q.answer.values;
  if (q.answer.type === "essay") Object.assign(raw, { modelAnswer: q.answer.model, rubric: q.answer.rubric, keywords: q.answer.keywords });
  return JSON.stringify(raw, (_, v) => (v === undefined ? undefined : v));
}

function randInt(n: number) {
  return Math.floor(Math.random() * n);
}

/** AI로 문제 초안 만들기 (자동 검사 결과 포함) */
export async function generateDrafts(input: GenInput): Promise<GenDraft[]> {
  const def = TYPE_MAP[input.type];
  if (!def || !AI_TYPES.includes(def.code)) throw new Error("AI로 만들 수 없는 유형이에요.");
  const count = Math.max(1, Math.min(5, input.count));
  // AI는 3번 정답을 좋아하므로 정답 위치를 미리 정해 준다
  const positions = Array.from({ length: count }, () => randInt(5) + 1);
  const ex = seedExample(def.code);

  const lines = [
    `[유형] ${def.label} (${def.code})${def.mockNo ? ` · 모의고사 ${def.mockNo}번 유형` : ""}`,
    `[발문] ${def.instruction}`,
    `[유형 작성법] ${def.guide}`,
    `[형식] ${def.format === "mcq" ? "객관식 5지선다: choices 5개 + answerChoice" : def.format === "short" ? "단답형: answerTexts에 칸마다 허용 답안(대소문자·동의 표현 포함)" : "서술형: modelAnswer, rubric(배점 기준), keywords"}`,
    DIFF_GUIDE[input.difficulty] ?? DIFF_GUIDE[3],
    input.grade ? `[대상 학년] ${input.grade}` : "",
    input.grammarPoint ? `[문법 단원] ${input.grammarPoint} — 이 문법을 정확히 묻는 문제로 만든다.` : "",
    input.topic ? `[소재] ${input.topic}` : "[소재] 문제마다 서로 다른 소재",
    input.sourcePassage
      ? `[원본 지문] 아래 지문을 바탕으로 문제를 만든다. 내용과 흐름은 유지하되, 유형에 필요한 마크업과 변형(밑줄, 빈칸, 순서 나누기 등)을 넣는다. ${count > 1 ? "문제마다 다른 부분을 묻는다." : ""}\n"""\n${input.sourcePassage.slice(0, 4000)}\n"""`
      : "",
    input.twinOf
      ? `[쌍둥이 원본] 아래 문제와 같은 유형·구조·난이도로, 소재와 지문이 완전히 다른 새 문제를 만든다.\n${JSON.stringify({ passage: input.twinOf.passage, ...input.twinOf.content, answer: input.twinOf.answer })}`
      : "",
    ex && !input.twinOf ? `[형식 예시 — 이 형식만 참고하고 내용은 절대 따라 하지 말 것]\n${exampleJson(ex)}` : "",
    def.format === "mcq" ? `[정답 위치] ${positions.map((p, i) => `${i + 1}번 문제의 정답은 ${CHOICE_MARKS[p - 1]}`).join(", ")}` : "",
    `[개수] 문제 ${count}개를 items 배열로 만든다. 각 문제는 지문이 서로 달라야 한다.`,
    "vocab에는 지문의 중요 어휘 5~8개를 넣는다. passageTranslation은 지문 전체 해석(마크업 제외)이다.",
  ];

  const ai = requireAi();
  const res = await ai.json<{ items: RawItem[] }>({
    system: SYSTEM,
    prompt: lines.filter(Boolean).join("\n\n"),
    schema: { type: "object", properties: { items: { type: "array", items: ITEM_SCHEMA } }, required: ["items"] },
    temperature: 0.9,
    heavy: true,
  });
  return (res.items ?? []).slice(0, count).map((raw) => toDraft(def.code, raw));
}

function clean(s: unknown) {
  return typeof s === "string" ? s.replace(/\r\n/g, "\n").trim() : "";
}

export function toDraft(type: string, raw: RawItem): GenDraft {
  const def = TYPE_MAP[type];
  const content: QuestionContent = { instruction: def.instruction };
  const body = clean(raw.passage);
  const parts = (raw.orderParts ?? []).map((p) => ({ label: clean(p.label).replace(/[()]/g, ""), text: clean(p.text) })).filter((p) => p.text);
  if (type === "order" && parts.length) content.orderParts = parts.map((p) => ({ label: p.label, text: p.text }));
  if (raw.given) content.given = { label: clean(raw.givenLabel) || undefined, text: clean(raw.given) };
  if (type === "summary" && content.given) content.givenPosition = "bottom";
  if (raw.chart?.categories?.length && raw.chart.series?.length) {
    const chart: ChartSpec = {
      type: "bar",
      title: clean(raw.chart.title),
      unit: clean(raw.chart.unit) || undefined,
      categories: raw.chart.categories.map(clean),
      series: raw.chart.series.slice(0, 3).map((s) => ({ name: clean(s.name), values: s.values.map(Number) })),
    };
    content.chart = chart;
  }
  if (raw.choices?.length) content.choices = raw.choices.map((c) => clean(c).replace(/^([①②③④⑤])\s+(?=\S)/, "") || clean(c));
  if (raw.blankLabels?.length) content.blankLabels = raw.blankLabels.map(clean);
  if (raw.wordBank?.length) content.wordBank = raw.wordBank.map(clean).filter(Boolean);
  if (raw.conditions?.length) content.conditions = raw.conditions.map(clean).filter(Boolean);

  let answer: QuestionAnswer;
  if (def.format === "mcq") answer = { type: "choice", value: Number(raw.answerChoice) || 0 };
  else if (def.format === "short") answer = { type: "text", values: (raw.answerTexts ?? []).map((alts) => alts.map(clean).filter(Boolean)).filter((a) => a.length) };
  else answer = { type: "essay", model: clean(raw.modelAnswer), rubric: clean(raw.rubric), keywords: raw.keywords?.map(clean).filter(Boolean) };

  const vocab = raw.vocab?.map((v) => ({ word: clean(v.word), meaning: clean(v.meaning) })).filter((v) => v.word && v.meaning);
  const translation = clean(raw.passageTranslation) || undefined;
  const draft: GenDraft = {
    // 지문이 있으면 지문 테이블에 저장(쌍둥이 찾기에 쓰임), 순서 배열처럼 본문이 없으면 해석은 해설에 둔다
    passage: body ? { body, translation, vocab } : null,
    content,
    answer,
    explanation: { rationale: clean(raw.rationale), vocab, translation: body ? undefined : translation },
    topicLabel: clean(raw.topicLabel) || undefined,
    issues: [],
  };
  draft.issues = checkDraft(type, draft, { strict: true });
  return draft;
}

/** AI가 정답을 모르는 상태에서 직접 풀어 보고, 출제 정답과 비교한다. */
export async function verifyDraft(type: string, d: GenDraft): Promise<AiVerification> {
  const def = TYPE_MAP[type];
  const now = new Date().toISOString();
  if (def.format === "essay") return { ok: true, notes: "서술형은 모범 답안을 선생님이 확인해 주세요.", checkedAt: now };
  const ai = requireAi();
  const c = d.content;
  const prompt = [
    `[발문] ${c.instruction}`,
    d.passage?.body ? `[지문]\n${d.passage.body}` : "",
    c.orderParts ? c.orderParts.map((p) => `${p.label} ${p.text}`).join("\n") : "",
    c.given ? `[${c.given.label ?? "주어진 글"}] ${c.given.text}` : "",
    c.chart ? `[도표] ${JSON.stringify(c.chart)}` : "",
    c.wordBank ? `[단어] ${c.wordBank.join(" / ")}` : "",
    c.choices ? c.choices.map((x, i) => `${CHOICE_MARKS[i]} ${x}`).join("\n") : "",
    "문제를 직접 풀어라. 정답이 없거나 둘 이상이면 issues에 구체적으로 적어라. 객관식이면 answerChoice(1~5), 단답형이면 answerTexts(칸마다 하나)를 채운다.",
  ]
    .filter(Boolean)
    .join("\n\n");
  const r = await ai.json<{ answerChoice?: number; answerTexts?: string[]; confidence: number; issues?: string[] }>({
    system: "너는 영어 시험 검수 위원이다. 마크업 <u1>…</u1>은 ① 밑줄, <blank>는 빈칸, <pos1>은 ( ① ) 위치를 뜻한다.",
    prompt,
    temperature: 0,
    schema: {
      type: "object",
      properties: {
        answerChoice: { type: "integer" },
        answerTexts: { type: "array", items: { type: "string" } },
        confidence: { type: "number", description: "0~1" },
        issues: { type: "array", items: { type: "string" } },
      },
      required: ["confidence"],
    },
  });
  let ok = false;
  let solver = "";
  if (d.answer.type === "choice") {
    ok = r.answerChoice === d.answer.value;
    solver = r.answerChoice ? CHOICE_MARKS[r.answerChoice - 1] ?? String(r.answerChoice) : "-";
  } else if (d.answer.type === "text") {
    const got = r.answerTexts ?? [];
    ok = d.answer.values.every((alts, i) => alts.some((a) => normalizeText(a) === normalizeText(got[i] ?? "")));
    solver = got.join(" / ");
  }
  const issues = (r.issues ?? []).filter(Boolean);
  if (issues.length) ok = false;
  return { ok, solverAnswer: solver, notes: [ok ? "AI 검수 통과" : "AI가 푼 답이 출제 정답과 달라요", ...issues].join(" · "), checkedAt: now };
}
