/**
 * 자동 채점 규칙 (객관식·단답형). 서술형(essay)은 AI 1차 채점 + 선생님 확정.
 * 순수 함수라 테스트하기 쉽다 (grading.test.ts).
 */
import type { AnswerResponse, QuestionAnswer } from "./types";

export type GradeResult = {
  /** null = 채점 대기 (서술형) */
  isCorrect: boolean | null;
  score: number | null;
  maxScore: number;
};

/** 대소문자·공백·따옴표·끝 문장부호 차이는 무시 */
export function normalizeText(s: string): string {
  return s
    .normalize("NFKC")
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s*([,;:])\s*/g, "$1 ")
    .trim()
    .replace(/[.!?]+$/g, "")
    .trim();
}

function matches(input: string, accepted: string[]): boolean {
  const n = normalizeText(input);
  if (!n) return false;
  return accepted.some((a) => normalizeText(a) === n);
}

/** 단답형: 칸별 정답 수 (anyOrder 면 순서 무관 매칭) */
export function countTextMatches(answer: { values: string[][]; anyOrder?: boolean }, texts: string[]): number {
  const inputs = answer.values.map((_, i) => texts[i] ?? "");
  if (!answer.anyOrder) return answer.values.reduce((n, acc, i) => n + (matches(inputs[i], acc) ? 1 : 0), 0);
  const used = new Set<number>();
  let n = 0;
  for (const input of inputs) {
    const idx = answer.values.findIndex((acc, j) => !used.has(j) && matches(input, acc));
    if (idx >= 0) {
      used.add(idx);
      n++;
    }
  }
  return n;
}

export function gradeResponse(answer: QuestionAnswer, response: AnswerResponse | null | undefined, points: number): GradeResult {
  const r = response ?? {};
  if (answer.type === "choice") {
    const ok = r.choice === answer.value;
    return { isCorrect: ok, score: ok ? points : 0, maxScore: points };
  }
  if (answer.type === "text") {
    const total = answer.values.length || 1;
    const hit = countTextMatches(answer, r.texts ?? []);
    // 칸이 여러 개면 부분 점수 (0.5점 단위)
    const score = hit === total ? points : Math.floor(((points * hit) / total) * 2) / 2;
    return { isCorrect: hit === total, score, maxScore: points };
  }
  // essay
  if (!r.essay?.trim()) return { isCorrect: false, score: 0, maxScore: points };
  return { isCorrect: null, score: null, maxScore: points };
}

export function hasResponse(r: AnswerResponse | null | undefined): boolean {
  if (!r) return false;
  return r.choice != null || (r.texts?.some((t) => t.trim()) ?? false) || !!r.essay?.trim();
}

/** 응답을 사람이 읽을 수 있는 문자열로 */
export function responseText(r: AnswerResponse | null | undefined): string {
  if (!r) return "";
  if (r.choice != null) return "①②③④⑤"[r.choice - 1] ?? String(r.choice);
  if (r.texts) return r.texts.filter((t) => t.trim()).join(" / ");
  return r.essay ?? "";
}
