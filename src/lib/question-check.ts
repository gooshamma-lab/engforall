import { TYPE_MAP } from "./question-types";
import type { PassagePart, QuestionAnswer, QuestionContent, QuestionExplanation, VocabEntry } from "./types";

export type GenDraft = {
  passage: { body: string; parts?: PassagePart[]; translation?: string; vocab?: VocabEntry[] } | null;
  content: QuestionContent;
  answer: QuestionAnswer;
  explanation: QuestionExplanation;
  topicLabel?: string;
  issues: string[];
};

function hasAll(text: string, tags: string[]) {
  return tags.every((t) => text.includes(`<${t}>`));
}

/** 규칙 검사: 형식 오류를 찾는다 (빈 배열이면 통과) */
/** strict: AI 생성 문제용 추가 검사 (해설 필수, 지문 길이) */
export function checkDraft(type: string, d: GenDraft, opts: { strict?: boolean } = {}): string[] {
  const def = TYPE_MAP[type];
  const issues: string[] = [];
  // 문제 전용 지문(content.passage)이 있으면 화면에서도 그것이 공유 지문을 대신한다
  const body = d.content.passage ?? d.passage?.body ?? "";
  const c = d.content;
  if (def.format === "mcq") {
    if (c.choices?.length !== 5) issues.push(`선택지가 5개가 아니에요 (${c.choices?.length ?? 0}개).`);
    if (d.answer.type === "choice" && !d.answer.value) issues.push("정답을 골라 주세요.");
    else if (d.answer.type !== "choice" || d.answer.value < 1 || d.answer.value > 5) issues.push("정답 번호가 올바르지 않아요.");
    if (c.choices && new Set(c.choices.map((x) => x.toLowerCase())).size !== c.choices.length) issues.push("같은 선택지가 있어요.");
  }
  if (def.format === "short" && (d.answer.type !== "text" || !d.answer.values.length)) issues.push("정답이 비어 있어요.");
  if (def.format === "essay" && (d.answer.type !== "essay" || !d.answer.model)) issues.push("모범 답안이 비어 있어요.");
  const need: Record<string, string[]> = {
    grammar: ["u1", "u2", "u3", "u4", "u5"],
    vocabulary: ["u1", "u2", "u3", "u4", "u5"],
    reference: ["u1", "u2", "u3", "u4", "u5"],
    chart: ["u1", "u2", "u3", "u4", "u5"],
    blank: ["blank"],
    connector: ["blankA", "blankB"],
    irrelevant: ["n1", "n2", "n3", "n4", "n5"],
    insertion: ["pos1", "pos2", "pos3", "pos4", "pos5"],
    implication: ["u"],
    grammar_fix: ["u1", "u2", "u3", "u4", "u5"],
  };
  if (need[type] && !hasAll(body, need[type])) issues.push(`지문에 필요한 표시(${need[type].map((t) => `<${t}>`).join(" ")})가 빠졌어요.`);
  if (type === "chart" && !c.chart) issues.push("도표 데이터가 없어요.");
  if (type === "order" && (c.orderParts?.length ?? 0) !== 3) issues.push("(A)(B)(C) 세 부분이 필요해요.");
  if ((type === "insertion" || type === "order") && !c.given) issues.push("주어진 문장(글)이 없어요.");
  if (type === "summary" && !(c.given?.text.includes("<blankA>") && c.given.text.includes("<blankB>"))) issues.push("요약문에 (A)(B) 빈칸이 없어요.");
  if (type === "arrange" && !c.wordBank?.length) issues.push("배열할 단어가 없어요.");
  if (["cond_writing"].includes(type) && !c.conditions?.length) issues.push("조건이 없어요.");
  if (!body && !d.passage?.parts?.length && !c.given && !c.orderParts && !["grammar_choice", "grammar_wrong", "arrange", "cond_writing"].includes(type)) issues.push("지문이 없어요.");
  if (opts.strict && body && body.split(/\s+/).length < 25 && def.category === "mock") issues.push("지문이 너무 짧아요.");
  if (opts.strict && !d.explanation.rationale) issues.push("해설이 없어요.");
  return issues;
}

