import "server-only";
import { getAi } from "./provider";
import { normalizeText } from "@/lib/grading";
import type { QuestionAnswer, QuestionContent } from "@/lib/types";

export type EssayGrade = { score: number; feedback: string; by: "ai" | "rule" };

const SYSTEM = `너는 한국 중·고등학교 영어 서술형 채점 교사다. 채점 기준(rubric)과 모범 답안을 근거로 공정하고 일관되게 채점한다.
- 철자·문법 오류는 기준에 따라 감점한다. 의미가 통하는 다른 표현은 인정한다.
- 피드백은 학생에게 직접 말하듯 한국어 2~3문장으로, 무엇이 맞았고 무엇을 고치면 되는지 구체적으로 쓴다.`;

/** 서술형 1차 채점. AI 키가 없으면 키워드 규칙으로 대략 채점(선생님 확정 필요). */
export async function gradeEssay(
  content: QuestionContent,
  answer: Extract<QuestionAnswer, { type: "essay" }>,
  response: string,
  maxScore: number,
): Promise<EssayGrade> {
  const ai = getAi();
  if (ai) {
    try {
      const r = await ai.json<{ score: number; feedback: string }>({
        system: SYSTEM,
        temperature: 0.1,
        prompt: [
          `[문제] ${content.instruction}`,
          content.given ? `[제시문] ${content.given.text}` : "",
          content.conditions?.length ? `[조건]\n${content.conditions.map((c, i) => `${i + 1}. ${c}`).join("\n")}` : "",
          content.wordBank?.length ? `[주어진 단어] ${content.wordBank.join(", ")}` : "",
          `[모범 답안] ${answer.model}`,
          `[채점 기준] ${answer.rubric}`,
          `[만점] ${maxScore}점 (0.5점 단위)`,
          `[학생 답안] ${response}`,
        ]
          .filter(Boolean)
          .join("\n\n"),
        schema: {
          type: "object",
          properties: {
            score: { type: "number", description: `0 이상 ${maxScore} 이하, 0.5 단위` },
            feedback: { type: "string" },
          },
          required: ["score", "feedback"],
        },
      });
      const score = Math.max(0, Math.min(maxScore, Math.round((Number(r.score) || 0) * 2) / 2));
      return { score, feedback: String(r.feedback ?? "").slice(0, 600), by: "ai" };
    } catch (e) {
      console.error("[ai] essay grading failed", e);
    }
  }
  return ruleGrade(answer, response, maxScore);
}

function ruleGrade(answer: Extract<QuestionAnswer, { type: "essay" }>, response: string, maxScore: number): EssayGrade {
  const n = normalizeText(response);
  if (n === normalizeText(answer.model)) return { score: maxScore, feedback: "모범 답안과 일치해요.", by: "rule" };
  const kws = answer.keywords?.length ? answer.keywords : answer.model.split(/\s+/).filter((w) => w.length > 3);
  const hit = kws.filter((k) => n.includes(normalizeText(k))).length;
  const ratio = kws.length ? hit / kws.length : 0;
  const score = Math.round(maxScore * ratio * 2) / 2;
  return {
    score,
    feedback: `핵심 표현 ${kws.length}개 중 ${hit}개를 사용했어요. (자동 추정 점수 — 선생님 확인 후 확정돼요)`,
    by: "rule",
  };
}
