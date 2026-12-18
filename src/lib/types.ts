/** 공통 타입 정의 — DB jsonb 컬럼과 화면에서 함께 쓴다. */

export type Grade = "중1" | "중2" | "중3" | "고1" | "고2" | "고3";
export const GRADES: Grade[] = ["중1", "중2", "중3", "고1", "고2", "고3"];

export type QuestionFormat = "mcq" | "short" | "essay";
export type QuestionCategory = "mock" | "naesin" | "grammar" | "vocab";
export type Scope = "public" | "academy" | "private";
export type ContentStatus = "draft" | "pending" | "approved" | "rejected";

export type ChartSpec = {
  type: "bar";
  title: string;
  unit?: string;
  categories: string[];
  series: { name: string; values: number[] }[];
};

export type TableSpec = {
  caption?: string;
  headers: string[];
  rows: string[][];
};

export type PassagePart = { label: string; text: string };
export type VocabEntry = { word: string; meaning: string };

/**
 * 문제 본문.
 * 지문(passage)·선택지 등 텍스트에는 마크업을 쓸 수 있다 (src/lib/markup.ts 참고).
 */
export type QuestionContent = {
  /** 발문. 예: "다음 글의 주제로 가장 적절한 것은?" */
  instruction: string;
  /** 문제 전용 지문 (공유 지문이 아니라 이 문제에 맞게 밑줄 등을 넣은 버전) */
  passage?: string;
  /** 박스: 주어진 문장, 요약문, <보기>, 조건 등 */
  given?: { label?: string; text: string };
  /** given 박스 위치 */
  givenPosition?: "top" | "bottom";
  /** 순서 배열 문제의 (A)(B)(C) */
  orderParts?: PassagePart[];
  table?: TableSpec;
  chart?: ChartSpec;
  imageUrl?: string;
  choices?: string[];
  /** 지문 아래 *각주 */
  footnotes?: VocabEntry[];
  /** 서술형 조건 */
  conditions?: string[];
  /** 단어 배열용 단어 */
  wordBank?: string[];
  /** 단답형 입력칸 이름 (예: ["(A)", "(B)"]) */
  blankLabels?: string[];
};

export type QuestionAnswer =
  | { type: "choice"; value: number } // 1~5
  | { type: "text"; values: string[][]; anyOrder?: boolean } // 칸마다 허용 답안 목록
  | { type: "essay"; model: string; rubric: string; keywords?: string[] };

export type QuestionExplanation = {
  /** 정답 근거 */
  rationale: string;
  /** 지문 해석 (공유 지문이면 passage.translation 사용) */
  translation?: string;
  /** 주요 어휘 */
  vocab?: VocabEntry[];
  /** 선택지별 오답 해설 (선택) */
  choiceNotes?: string[];
};

export type AiVerification = {
  ok: boolean;
  solverAnswer?: string;
  notes?: string;
  checkedAt: string;
};

export type AnswerResponse = {
  choice?: number;
  texts?: string[];
  essay?: string;
};

export type WorksheetSettings = {
  subtitle?: string;
  showDifficulty?: boolean;
  columns?: 1 | 2;
  /** 생성 조건 기록 (다시 만들기용) */
  recipe?: unknown;
};

export type ReportData = {
  studentName: string;
  academyName: string;
  className?: string;
  periodLabel: string;
  assignmentsTotal: number;
  assignmentsDone: number;
  avgScorePct: number | null;
  prevAvgScorePct: number | null;
  solved: number;
  correctRate: number | null;
  studyDays: number;
  streak: number;
  byType: { type: string; label: string; total: number; correct: number }[];
  trend: { date: string; title: string; pct: number }[];
  weakTypes: string[];
  /** 푼 문제가 적어(3문제 미만) 판단은 이르지만 정답률이 낮은 유형 */
  watchTypes?: string[];
  strongTypes: string[];
  predictedGrade: number | null;
};

export type Role = "pending" | "student" | "teacher" | "admin";
