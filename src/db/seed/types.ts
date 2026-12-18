import type { Grade, PassagePart, QuestionAnswer, QuestionContent, VocabEntry } from "@/lib/types";

export type SeedPassage = {
  id: string;
  title?: string;
  body: string;
  parts?: PassagePart[];
  translation: string;
  vocab?: VocabEntry[];
  textbookUnitId?: string;
  grade?: Grade;
};

export type SeedQuestion = {
  id: string;
  type: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  grade?: Grade;
  /** 단독 지문 (이 문제 전용, 마크업 포함) */
  passage?: Omit<SeedPassage, "id"> & { id?: string };
  /** 공유 지문 id (세트 문항) */
  passageRef?: string;
  content?: Partial<QuestionContent>;
  answer: QuestionAnswer;
  rationale: string;
  vocab?: VocabEntry[];
  grammarPointId?: string;
  textbookUnitId?: string;
  category?: "mock" | "naesin" | "grammar";
  tags?: string[];
};
