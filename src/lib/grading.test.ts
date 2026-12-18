import { describe, expect, it } from "vitest";
import { gradeResponse, normalizeText } from "./grading";

describe("normalizeText", () => {
  it("ignores case, spacing, curly quotes and trailing punctuation", () => {
    expect(normalizeText("  It’s   Fine. ")).toBe("it's fine");
    expect(normalizeText("A ,B")).toBe("a, b");
  });
});

describe("gradeResponse", () => {
  it("grades multiple choice", () => {
    expect(gradeResponse({ type: "choice", value: 3 }, { choice: 3 }, 2)).toEqual({ isCorrect: true, score: 2, maxScore: 2 });
    expect(gradeResponse({ type: "choice", value: 3 }, { choice: 1 }, 3)).toEqual({ isCorrect: false, score: 0, maxScore: 3 });
    expect(gradeResponse({ type: "choice", value: 3 }, null, 2).isCorrect).toBe(false);
  });

  it("grades short answers with alternatives and partial credit", () => {
    const ans = { type: "text" as const, values: [["which", "that"], ["were"]] };
    expect(gradeResponse(ans, { texts: ["That", "were"] }, 4)).toEqual({ isCorrect: true, score: 4, maxScore: 4 });
    expect(gradeResponse(ans, { texts: ["who", "were"] }, 4)).toEqual({ isCorrect: false, score: 2, maxScore: 4 });
    expect(gradeResponse(ans, { texts: ["who", "was"] }, 4).score).toBe(0);
  });

  it("supports any-order blanks", () => {
    const ans = { type: "text" as const, values: [["apple"], ["banana"]], anyOrder: true };
    expect(gradeResponse(ans, { texts: ["banana", "apple"] }, 2).isCorrect).toBe(true);
    expect(gradeResponse(ans, { texts: ["apple", "apple"] }, 2).score).toBe(1);
  });

  it("leaves essays pending unless blank", () => {
    const ans = { type: "essay" as const, model: "x", rubric: "y" };
    expect(gradeResponse(ans, { essay: "I think..." }, 5)).toEqual({ isCorrect: null, score: null, maxScore: 5 });
    expect(gradeResponse(ans, { essay: "  " }, 5)).toEqual({ isCorrect: false, score: 0, maxScore: 5 });
  });
});
