/**
 * 시험지 텍스트(붙여넣기·PDF·HWP에서 뽑은 글자)를 문제 단위로 자동 인식한다.
 * 완벽하지 않으므로 화면에서 선생님이 확인·수정한 뒤 등록한다.
 */
import { TYPE_MAP } from "./question-types";
import type { QuestionAnswer, QuestionContent } from "./types";
import type { GenDraft } from "./question-check";

export type ParsedQ = {
  no: number;
  type: string;
  instruction: string;
  passage: string;
  given?: string;
  orderParts?: { label: string; text: string }[];
  choices?: string[];
  /** 정답: 객관식이면 1~5, 주관식이면 글자 */
  answer?: number | string;
  /** 세트 문항이 함께 쓰는 지문 번호 범위 */
  groupRange?: [number, number];
  warnings: string[];
};

const MARKS = ["①", "②", "③", "④", "⑤"];
const MARK_RE = /[①②③④⑤]/;

/** 발문 키워드로 유형 추측 */
export function guessType(instruction: string, hasChoices: boolean, passage = ""): string {
  const s = instruction.replace(/\s+/g, " ");
  const rules: [RegExp, string][] = [
    [/목적/, "purpose"],
    [/심경/, "mood"],
    [/분위기/, "atmosphere"],
    [/주장/, "claim"],
    [/의미하는 바/, "implication"],
    [/요지/, "gist"],
    [/주제/, "topic"],
    [/제목/, "title"],
    [/도표/, "chart"],
    [/안내문/, "notice"],
    [/가리키는 대상/, "reference"],
    [/어법상.*(고쳐|바르게)/, "grammar_fix"],
    [/어법상 틀린 (문장|것을 고르)/, "grammar_wrong"],
    [/어법/, "grammar"],
    [/낱말의 쓰임|문맥상.*적절하지 않은/, "vocabulary"],
    [/요약.*(쓰시오|찾아)/, "summary_write"],
    [/요약/, "summary"],
    [/\(A\).*\(B\).*빈칸|빈칸 \(A\)/, "connector"],
    [/빈칸/, "blank"],
    [/관계 ?없는/, "irrelevant"],
    [/이어질 글의 순서|순서로 가장/, "order"],
    [/들어가기에|주어진 문장이 들어/, "insertion"],
    [/배열/, "arrange"],
    [/영작|조건.*쓰시오|우리말과 같은 뜻/, "cond_writing"],
    [/일치하지 않는|일치하는|내용으로 적절하지 않은|내용과/, "content_match"],
  ];
  for (const [re, t] of rules) if (re.test(s)) return t;
  if (!hasChoices) return "cond_writing";
  return passage.length > 200 ? "topic" : "grammar_choice";
}

function tidy(s: string) {
  return s
    .replace(/[ \t\u00a0\u3000]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();
}

/** 문단 안의 줄바꿈은 공백으로, 빈 줄은 문단 나눔으로 */
function unwrap(s: string) {
  return tidy(s)
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, " ").replace(/ {2,}/g, " ").trim())
    .filter(Boolean)
    .join("\n\n");
}

/** 정답표: "1 ③ 2 ④", "1. ③", "1-3", "18) 2" 등 */
export function parseAnswerKey(text: string): Map<number, string> {
  const m = new Map<number, string>();
  const re = /(?:^|[\s,/|])(\d{1,2})\s*(?:번)?\s*[.)\-:：]?\s*([①②③④⑤]|[1-5](?![0-9]))/g;
  for (const x of text.matchAll(re)) {
    const no = Number(x[1]);
    if (!m.has(no)) m.set(no, x[2]);
  }
  return m;
}

function choiceNo(v: string): number | undefined {
  const i = MARKS.indexOf(v);
  if (i >= 0) return i + 1;
  const n = Number(v);
  return n >= 1 && n <= 5 ? n : undefined;
}

/** 블록 안에서 마지막 ①…⑤ 묶음을 선택지로 본다 */
function splitChoices(block: string): { body: string; choices?: string[] } {
  let start = -1;
  for (let i = block.lastIndexOf("①"); i >= 0; i = block.lastIndexOf("①", i - 1)) {
    let pos = i;
    let ok = true;
    for (const mk of MARKS.slice(1)) {
      const j = block.indexOf(mk, pos + 1);
      if (j < 0) {
        ok = false;
        break;
      }
      pos = j;
    }
    if (ok) {
      start = i;
      break;
    }
    if (i === 0) break;
  }
  if (start < 0) return { body: block };
  const tail = block.slice(start);
  const choices: string[] = [];
  for (let k = 0; k < 5; k++) {
    const a = tail.indexOf(MARKS[k]);
    const b = k < 4 ? tail.indexOf(MARKS[k + 1], a + 1) : tail.length;
    choices.push(tidy(tail.slice(a + 1, b)).replace(/\n/g, " "));
  }
  // 마지막 선택지 뒤에 붙은 정답·해설은 잘라 낸다
  choices[4] = choices[4].split(/\s*(?:\[?정답|\[?해설|\*\s|※)/)[0].trim();
  // 어법·삽입처럼 번호만 고르는 문제는 선택지를 번호로 둔다
  if (choices.every((c) => !c)) return { body: block.slice(0, start), choices: [...MARKS] };
  return { body: block.slice(0, start), choices };
}

/** 원문 번호 표시를 EnQ 마크업으로 바꾼다 */
function toMarkup(type: string, passage: string): string {
  let p = passage;
  p = p.replace(/_{3,}|＿{2,}/g, "<blank>");
  p = p.replace(/\(([ABC])\)\s*<blank>/g, "<blank$1>");
  if (type === "insertion") {
    p = p.replace(/\(\s*([①②③④⑤])\s*\)/g, (_, mk: string) => `<pos${MARKS.indexOf(mk) + 1}>`);
  } else if (type === "irrelevant") {
    p = p.replace(/([①②③④⑤])\s*/g, (_, mk: string) => `<n${MARKS.indexOf(mk) + 1}>`);
  } else if (["grammar", "vocabulary", "reference", "grammar_fix", "chart"].includes(type)) {
    // "① word" → <u1>word</u1> (밑줄 범위를 알 수 없어 한 단어만 표시 — 화면에서 고칠 수 있음)
    p = p.replace(/([①②③④⑤])\s*([A-Za-z][A-Za-z'’-]*)/g, (_, mk: string, w: string) => {
      const n = MARKS.indexOf(mk) + 1;
      return `<u${n}>${w}</u${n}>`;
    });
  }
  return p;
}

/** 발문과 지문 나누기: 첫 물음표(또는 '시오.')까지가 발문 */
function splitInstruction(body: string) {
  const m = body.match(/^([\s\S]{2,240}?(?:\?|시오\.|시오|것은\??))(?:\s*\[\s*\d+\s*점\s*\])?\s*([\s\S]*)$/);
  if (m) return { instruction: tidy(m[1]).replace(/\n/g, " "), rest: m[2] };
  const nl = body.indexOf("\n");
  return nl > 0 ? { instruction: tidy(body.slice(0, nl)), rest: body.slice(nl + 1) } : { instruction: tidy(body), rest: "" };
}

export function parseExamText(input: string): ParsedQ[] {
  let text = input.replace(/\r\n?/g, "\n").replace(/\u000c/g, "\n");
  // 정답표 분리
  let key = new Map<number, string>();
  const keyAt = text.search(/\n\s*(?:\[?\s*(?:빠른\s*)?정답(?:\s*(?:및|과)\s*해설)?\s*\]?|정답표|ANSWER|Answers?)\s*[:：]?\s*\n/i);
  if (keyAt >= 0) {
    key = parseAnswerKey(text.slice(keyAt));
    text = text.slice(0, keyAt);
  }

  // [18~19] 공통 지문
  const groups: { from: number; to: number; passage: string }[] = [];
  text = text.replace(/\[\s*(\d{1,2})\s*[~∼～-]\s*(\d{1,2})\s*\]([^\n]*)\n([\s\S]*?)(?=\n\s*\1\s*[.)]\s)/g, (_, a: string, b: string, _h: string, body: string) => {
    groups.push({ from: Number(a), to: Number(b), passage: body });
    return "\n";
  });

  // 문제 번호로 나누기
  const re = /(?:^|\n)\s*(\d{1,2})\s*[.)]\s+/g;
  const starts: { no: number; at: number; bodyAt: number }[] = [];
  for (const m of text.matchAll(re)) {
    const no = Number(m[1]);
    const prev = starts[starts.length - 1];
    // 번호는 커져야 한다 (지문 속 "1." 같은 숫자 오인 방지)
    if (prev && no <= prev.no) continue;
    if (prev && no > prev.no + 5) continue;
    starts.push({ no, at: m.index!, bodyAt: m.index! + m[0].length });
  }
  const out: ParsedQ[] = [];
  starts.forEach((s, i) => {
    const block = text.slice(s.bodyAt, i + 1 < starts.length ? starts[i + 1].at : text.length);
    const warnings: string[] = [];
    // 블록 안의 정답 표시
    let inlineAnswer: string | undefined;
    const ia = block.match(/\[?\s*정답\s*\]?\s*[:：]?\s*([①②③④⑤]|[^\n]+)/);
    let work = block;
    if (ia) {
      inlineAnswer = ia[1].trim();
      work = block.slice(0, ia.index);
    }
    const { body, choices } = splitChoices(work);
    const { instruction, rest } = splitInstruction(body);
    const group = groups.find((g) => s.no >= g.from && s.no <= g.to);
    let passage = rest;
    const type = guessType(instruction, !!choices, (group?.passage ?? "") + passage);
    const q: ParsedQ = { no: s.no, type, instruction, passage: "", warnings };
    if (group) {
      q.groupRange = [group.from, group.to];
      passage = `${group.passage}\n\n${passage}`;
    }
    // 주어진 문장·글 (삽입·순서)
    if (type === "insertion" || type === "order") {
      const paras = tidy(passage).split(/\n{2,}|\n(?=\()/);
      if (type === "order") {
        const at = passage.search(/\(A\)/);
        if (at >= 0) {
          q.given = unwrap(passage.slice(0, at));
          const partsText = passage.slice(at);
          q.orderParts = ["A", "B", "C"]
            .map((l, k, arr) => {
              const a = partsText.indexOf(`(${l})`);
              if (a < 0) return null;
              const next = k < 2 ? partsText.indexOf(`(${arr[k + 1]})`, a + 3) : -1;
              return { label: l, text: unwrap(partsText.slice(a + 3, next > 0 ? next : undefined)) };
            })
            .filter((x): x is { label: string; text: string } => !!x);
          passage = "";
        }
      } else if (paras.length > 1) {
        q.given = unwrap(paras[0]);
        passage = paras.slice(1).join("\n\n");
      } else {
        const firstSentence = tidy(passage).match(/^[^.!?]+[.!?]/);
        if (firstSentence) {
          q.given = firstSentence[0].trim();
          passage = tidy(passage).slice(firstSentence[0].length);
        }
      }
    }
    if (type === "summary" || type === "summary_write") {
      const arrow = passage.lastIndexOf("↓");
      if (arrow >= 0) {
        q.given = toMarkup(type, unwrap(passage.slice(arrow + 1)));
        passage = passage.slice(0, arrow);
      }
    }
    q.passage = toMarkup(type, unwrap(passage));
    if (choices) q.choices = choices;
    const a = key.get(s.no) ?? inlineAnswer;
    if (a) {
      if (choices) {
        const n = choiceNo(a.trim().slice(0, 1));
        if (n) q.answer = n;
        else warnings.push("정답 번호를 읽지 못했어요.");
      } else q.answer = a.trim();
    } else warnings.push("정답을 찾지 못했어요. 직접 골라 주세요.");
    if (choices && choices.some((c) => !c)) warnings.push("빈 선택지가 있어요.");
    if (["grammar", "vocabulary", "reference"].includes(type) && !/<u5>/.test(q.passage)) warnings.push("밑줄 ①~⑤를 찾지 못했어요.");
    if (type === "blank" && !q.passage.includes("<blank>")) warnings.push("빈칸(____)을 찾지 못했어요.");
    out.push(q);
  });
  return out;
}

/** 인식 결과 → 저장용 초안 */
export function parsedToDraft(q: ParsedQ): GenDraft {
  const def = TYPE_MAP[q.type];
  const content: QuestionContent = { instruction: q.instruction || def?.instruction || "" };
  if (q.given) content.given = { text: q.given };
  if (q.orderParts?.length) content.orderParts = q.orderParts;
  if (def?.format === "mcq" && q.choices) content.choices = q.choices;
  let answer: QuestionAnswer;
  if (def?.format === "mcq") answer = { type: "choice", value: typeof q.answer === "number" ? q.answer : 0 };
  else if (def?.format === "short") answer = { type: "text", values: String(q.answer ?? "").split(/\s*\/\s*|\n/).filter(Boolean).map((v) => [v]) };
  else answer = { type: "essay", model: String(q.answer ?? ""), rubric: "모범 답안과 의미가 같고 문법·철자 오류가 없으면 만점." };
  if (q.type === "summary" && content.given) content.givenPosition = "bottom";
  return { passage: q.passage ? { body: q.passage } : null, content, answer, explanation: { rationale: "" }, issues: [] };
}

export const IMPORT_HAS_MARK = MARK_RE;
