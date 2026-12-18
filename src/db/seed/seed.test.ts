import { describe, expect, it } from "vitest";
import { checkDraft } from "../../lib/question-check";
import { TYPE_MAP } from "../../lib/question-types";
import { GRAMMAR_QUESTIONS } from "./grammar-q";
import { GRAMMAR_POINTS } from "./grammar";
import { MOCK_A } from "./mock-a";
import { MOCK_B } from "./mock-b";
import { MOCK_C } from "./mock-c";
import { SET_PASSAGES_A, SET_QUESTIONS_A } from "./sets-a";
import { TEXTBOOK_PASSAGES, TEXTBOOK_QUESTIONS } from "./textbook-a";

const ALL = [...MOCK_A, ...SET_QUESTIONS_A, ...TEXTBOOK_QUESTIONS, ...GRAMMAR_QUESTIONS, ...MOCK_B, ...MOCK_C];
const SHARED = new Map([...SET_PASSAGES_A, ...TEXTBOOK_PASSAGES].map((p) => [p.id, p]));
const GP = new Set(GRAMMAR_POINTS.map((g) => g.id));

describe("시드 문제", () => {
  it("100문항 이상, id 중복 없음", () => {
    expect(ALL.length).toBeGreaterThanOrEqual(100);
    expect(new Set(ALL.map((q) => q.id)).size).toBe(ALL.length);
  });

  it("실전 모의고사 28문항을 채울 만큼 유형별 문항이 있다", () => {
    const need: Record<string, number> = { blank: 4, notice: 2, order: 2, insertion: 2 };
    for (const [type, n] of Object.entries(need)) expect(ALL.filter((q) => q.type === type).length, type).toBeGreaterThanOrEqual(n);
  });

  for (const q of ALL) {
    it(`${q.id} 형식 검사`, () => {
      expect(TYPE_MAP[q.type], "유형").toBeDefined();
      if (q.grammarPointId) expect(GP.has(q.grammarPointId), "문법 단원").toBe(true);
      const shared = q.passageRef ? SHARED.get(q.passageRef) : undefined;
      if (q.passageRef) expect(shared, "공유 지문").toBeDefined();
      const p = q.passage ?? shared;
      const issues = checkDraft(q.type, {
        passage: p && (p.body.trim() || p.parts?.length) ? { body: p.body, parts: p.parts } : null,
        content: { instruction: TYPE_MAP[q.type].instruction, ...q.content },
        answer: q.answer,
        explanation: { rationale: q.rationale },
        issues: [],
      });
      expect(issues).toEqual([]);
    });
  }
});
