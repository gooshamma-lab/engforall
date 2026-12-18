import { describe, expect, it } from "vitest";
import { parseWordLines } from "./vocab";

describe("parseWordLines", () => {
  it("handles common separators", () => {
    expect(parseWordLines("abandon - 버리다\nbenefit\t이익\n3. crucial: 중대한\nfigure out 알아내다")).toEqual([
      { word: "abandon", meaning: "버리다" },
      { word: "benefit", meaning: "이익" },
      { word: "crucial", meaning: "중대한" },
      { word: "figure out", meaning: "알아내다" },
    ]);
  });
  it("skips lines without a meaning", () => {
    expect(parseWordLines("hello\n\n")).toEqual([]);
  });
});
