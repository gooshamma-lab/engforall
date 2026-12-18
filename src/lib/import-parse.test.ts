import { describe, expect, it } from "vitest";
import { parseAnswerKey, parseExamText, parsedToDraft } from "./import-parse";
import { checkDraft } from "./question-check";

const SAMPLE = `2026학년도 3월 고1 영어 단원평가

18. 다음 글의 목적으로 가장 적절한 것은?
Dear Parents,
We are planning a field trip to the science museum next month.
Please sign the attached form and return it by Friday.
① 현장 학습 동의서 제출을 요청하려고
② 박물관 개관을 홍보하려고
③ 과학 경시대회를 안내하려고
④ 학부모 회의 일정을 알리려고
⑤ 급식 메뉴 변경을 공지하려고

19. 다음 글의 밑줄 친 부분 중, 어법상 틀린 것은?
The memories that ① last the longest are usually emotional. Information that is reviewed several times ② are more likely to be stored. Sleep ③ helps as well, because the brain uses that time ④ to organize the day. This is ⑤ why we remember.
① ② ③ ④ ⑤

20. 다음 빈칸에 들어갈 말로 가장 적절한 것은?
Most breakthroughs are the result of _______. Edison tested thousands of materials.
① luck ② patience ③ money ④ talent ⑤ fame

21. 글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳은?
However, the drops actually come from the air.

When you leave a cold glass on a table, drops appear. ( ① ) Many people think water leaked. ( ② ) Air contains vapor. ( ③ ) It cools down. ( ④ ) It becomes liquid. ( ⑤ )
① ② ③ ④ ⑤

[정답]
18 ①  19 ②  20 ②  21 ②
`;

describe("parseExamText", () => {
  const qs = parseExamText(SAMPLE);
  it("문제 번호로 나눈다", () => {
    expect(qs.map((q) => q.no)).toEqual([18, 19, 20, 21]);
  });
  it("유형·정답·선택지를 인식한다", () => {
    expect(qs[0].type).toBe("purpose");
    expect(qs[0].choices?.[0]).toBe("현장 학습 동의서 제출을 요청하려고");
    expect(qs[0].answer).toBe(1);
    expect(qs[1].type).toBe("grammar");
    expect(qs[1].passage).toContain("<u2>are</u2>");
    expect(qs[1].answer).toBe(2);
    expect(qs[2].type).toBe("blank");
    expect(qs[2].passage).toContain("<blank>");
    expect(qs[2].choices).toEqual(["luck", "patience", "money", "talent", "fame"]);
    expect(qs[3].type).toBe("insertion");
    expect(qs[3].given).toContain("However");
    expect(qs[3].passage).toContain("<pos5>");
  });
  it("저장 형식으로 바꾸면 검사를 통과한다 (해설 없이)", () => {
    for (const q of qs) expect(checkDraft(q.type, parsedToDraft(q))).toEqual([]);
  });
});

describe("parseAnswerKey", () => {
  it("여러 형식을 읽는다", () => {
    const m = parseAnswerKey("1. ③ 2) 4 3-⑤ 10 ①");
    expect([...m.entries()]).toEqual([
      [1, "③"],
      [2, "4"],
      [3, "⑤"],
      [10, "①"],
    ]);
  });
});
