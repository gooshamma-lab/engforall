import type { QuestionCategory, QuestionFormat } from "./types";

export type QuestionTypeDef = {
  code: string;
  label: string;
  group: string;
  format: QuestionFormat;
  category: QuestionCategory;
  /** 수능·모의고사 문항 번호 */
  mockNo?: string;
  instruction: string;
  /** 실전 모의고사 배점 */
  points: number;
  /** AI 생성 시 참고할 유형 설명 */
  guide: string;
};

export const QUESTION_GROUPS = [
  "대의파악",
  "세부정보",
  "어법·어휘",
  "빈칸 추론",
  "간접쓰기",
  "요약·장문",
  "서술형",
  "문법",
  "어휘",
] as const;

export const QUESTION_TYPES: QuestionTypeDef[] = [
  // 대의파악
  { code: "purpose", label: "글의 목적", group: "대의파악", format: "mcq", category: "mock", mockNo: "18", instruction: "다음 글의 목적으로 가장 적절한 것은?", points: 2, guide: "편지·공지 형식의 글. 선택지는 한국어 '~하려고' 형태 5개." },
  { code: "mood", label: "심경 변화", group: "대의파악", format: "mcq", category: "mock", mockNo: "19", instruction: "다음 글에 드러난 'I'의 심경 변화로 가장 적절한 것은?", points: 2, guide: "1인칭 일화. 선택지는 'nervous → relieved' 형태의 영어 형용사 쌍 5개." },
  { code: "claim", label: "필자의 주장", group: "대의파악", format: "mcq", category: "mock", mockNo: "20", instruction: "다음 글에서 필자가 주장하는 바로 가장 적절한 것은?", points: 2, guide: "주장이 담긴 논설문. 선택지는 한국어 '~해야 한다' 5개." },
  { code: "implication", label: "함축 의미", group: "대의파악", format: "mcq", category: "mock", mockNo: "21", instruction: "밑줄 친 부분이 다음 글에서 의미하는 바로 가장 적절한 것은?", points: 3, guide: "지문 속 비유적 표현 하나를 <u>...</u>로 밑줄. 선택지는 영어 풀어쓰기 5개." },
  { code: "gist", label: "글의 요지", group: "대의파악", format: "mcq", category: "mock", mockNo: "22", instruction: "다음 글의 요지로 가장 적절한 것은?", points: 2, guide: "선택지는 한국어 서술문 5개." },
  { code: "topic", label: "글의 주제", group: "대의파악", format: "mcq", category: "mock", mockNo: "23", instruction: "다음 글의 주제로 가장 적절한 것은?", points: 2, guide: "선택지는 영어 명사구 5개." },
  { code: "title", label: "글의 제목", group: "대의파악", format: "mcq", category: "mock", mockNo: "24", instruction: "다음 글의 제목으로 가장 적절한 것은?", points: 2, guide: "선택지는 영어 제목 5개." },
  { code: "atmosphere", label: "분위기", group: "대의파악", format: "mcq", category: "mock", instruction: "다음 글에 드러난 분위기로 가장 적절한 것은?", points: 2, guide: "묘사 위주의 글. 선택지는 'calm and peaceful' 형태 5개." },
  // 세부정보
  { code: "chart", label: "도표 이해", group: "세부정보", format: "mcq", category: "mock", mockNo: "25", instruction: "다음 도표의 내용과 일치하지 않는 것은?", points: 2, guide: "chart 데이터와 지문 문장 5개에 <u1>~<u5> 번호. 하나만 도표와 불일치." },
  { code: "content_match", label: "내용 불일치(인물)", group: "세부정보", format: "mcq", category: "mock", mockNo: "26", instruction: "다음 글의 내용과 일치하지 않는 것은?", points: 2, guide: "가상 인물 전기문. 선택지는 한국어 사실 진술 5개." },
  { code: "notice", label: "안내문", group: "세부정보", format: "mcq", category: "mock", mockNo: "27~28", instruction: "다음 안내문의 내용과 일치하는 것은?", points: 2, guide: "행사 안내문. 선택지는 한국어 사실 진술 5개." },
  { code: "reference", label: "지칭 대상", group: "세부정보", format: "mcq", category: "mock", instruction: "밑줄 친 부분이 가리키는 대상이 나머지 넷과 다른 것은?", points: 2, guide: "대명사 5개에 <u1>~<u5>." },
  // 어법·어휘
  { code: "grammar", label: "어법", group: "어법·어휘", format: "mcq", category: "mock", mockNo: "29", instruction: "다음 글의 밑줄 친 부분 중, 어법상 틀린 것은?", points: 3, guide: "지문에 <u1>~<u5> 밑줄 5개, 하나만 어법 오류." },
  { code: "vocabulary", label: "어휘", group: "어법·어휘", format: "mcq", category: "mock", mockNo: "30", instruction: "다음 글의 밑줄 친 부분 중, 문맥상 낱말의 쓰임이 적절하지 않은 것은?", points: 2, guide: "지문에 <u1>~<u5> 밑줄 5개 낱말, 하나만 반의어로 바꿈." },
  // 빈칸
  { code: "blank", label: "빈칸 추론", group: "빈칸 추론", format: "mcq", category: "mock", mockNo: "31~34", instruction: "다음 빈칸에 들어갈 말로 가장 적절한 것은?", points: 2, guide: "핵심 개념 자리에 <blank>. 선택지는 영어 단어·구 5개." },
  { code: "connector", label: "연결어", group: "빈칸 추론", format: "mcq", category: "mock", instruction: "다음 글의 빈칸 (A), (B)에 들어갈 말로 가장 적절한 것은?", points: 2, guide: "<blankA>, <blankB> 두 곳. 선택지는 'However … Therefore' 형태 5개." },
  // 간접쓰기
  { code: "irrelevant", label: "무관한 문장", group: "간접쓰기", format: "mcq", category: "mock", mockNo: "35", instruction: "다음 글에서 전체 흐름과 관계 없는 문장은?", points: 2, guide: "도입 문장 뒤 다섯 문장 앞에 ①~⑤ (<n1>…<n5>). 하나가 무관." },
  { code: "order", label: "글의 순서", group: "간접쓰기", format: "mcq", category: "mock", mockNo: "36~37", instruction: "주어진 글 다음에 이어질 글의 순서로 가장 적절한 것은?", points: 2, guide: "given에 도입부, orderParts에 (A)(B)(C). 선택지는 (A)-(C)-(B) 형태 5개." },
  { code: "insertion", label: "문장 삽입", group: "간접쓰기", format: "mcq", category: "mock", mockNo: "38~39", instruction: "글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳은?", points: 2, guide: "given에 빠진 문장, 지문에 <pos1>~<pos5>. 선택지는 ①~⑤." },
  // 요약·장문
  { code: "summary", label: "요약문 완성", group: "요약·장문", format: "mcq", category: "mock", mockNo: "40", instruction: "다음 글의 내용을 한 문장으로 요약하고자 한다. 빈칸 (A), (B)에 들어갈 말로 가장 적절한 것은?", points: 2, guide: "given(위치 bottom)에 <blankA>, <blankB>가 있는 요약문. 선택지는 'word … word' 5개." },
  { code: "long_title", label: "장문 제목", group: "요약·장문", format: "mcq", category: "mock", mockNo: "41", instruction: "윗글의 제목으로 가장 적절한 것은?", points: 2, guide: "장문(약 280단어) 세트의 첫 문항." },
  { code: "long_vocab", label: "장문 어휘", group: "요약·장문", format: "mcq", category: "mock", mockNo: "42", instruction: "밑줄 친 (a)~(e) 중에서 문맥상 낱말의 쓰임이 적절하지 않은 것은?", points: 3, guide: "장문 세트 지문에 <ua>~<ue>." },
  { code: "set_order", label: "복합 장문 순서", group: "요약·장문", format: "mcq", category: "mock", mockNo: "43", instruction: "주어진 글 (A)에 이어질 내용을 순서에 맞게 배열한 것으로 가장 적절한 것은?", points: 2, guide: "parts (A)(B)(C)(D) 이야기." },
  { code: "set_reference", label: "복합 장문 지칭", group: "요약·장문", format: "mcq", category: "mock", mockNo: "44", instruction: "밑줄 친 (a)~(e) 중에서 가리키는 대상이 나머지 넷과 다른 것은?", points: 2, guide: "parts에 <ua>~<ue> 대명사." },
  { code: "set_content", label: "복합 장문 내용", group: "요약·장문", format: "mcq", category: "mock", mockNo: "45", instruction: "윗글에 관한 내용으로 적절하지 않은 것은?", points: 2, guide: "한국어 선택지 5개." },
  // 서술형
  { code: "cond_writing", label: "조건 영작", group: "서술형", format: "essay", category: "naesin", instruction: "다음 우리말과 같은 뜻이 되도록 <조건>에 맞게 영작하시오.", points: 5, guide: "conditions에 조건, 모범답안과 채점기준." },
  { code: "arrange", label: "단어 배열", group: "서술형", format: "short", category: "naesin", instruction: "주어진 단어를 바르게 배열하여 문장을 완성하시오.", points: 4, guide: "wordBank에 섞인 단어, 정답은 완성 문장." },
  { code: "summary_write", label: "요약문 빈칸 쓰기", group: "서술형", format: "short", category: "naesin", instruction: "다음 글의 내용을 요약할 때, 빈칸 (A), (B)에 들어갈 알맞은 말을 본문에서 찾아 쓰시오.", points: 4, guide: "given에 요약문, blankLabels [(A),(B)]." },
  { code: "grammar_fix", label: "어법 고쳐쓰기", group: "서술형", format: "short", category: "naesin", instruction: "다음 글의 밑줄 친 ①~⑤ 중 어법상 틀린 것을 하나 찾아 번호를 쓰고 바르게 고쳐 쓰시오.", points: 4, guide: "blankLabels [틀린 번호, 고친 형태]." },
  // 문법
  { code: "grammar_choice", label: "문법 객관식", group: "문법", format: "mcq", category: "grammar", instruction: "다음 빈칸에 들어갈 말로 알맞은 것은?", points: 2, guide: "단원 문법을 묻는 짧은 문장 문제." },
  { code: "grammar_wrong", label: "어법상 틀린 문장", group: "문법", format: "mcq", category: "grammar", instruction: "다음 중 어법상 틀린 문장은?", points: 2, guide: "영어 문장 5개 중 하나가 틀림." },
  // 어휘
  { code: "vocab_meaning", label: "단어 뜻 고르기", group: "어휘", format: "mcq", category: "vocab", instruction: "다음 단어의 뜻으로 알맞은 것은?", points: 1, guide: "" },
  { code: "vocab_spelling", label: "영단어 쓰기", group: "어휘", format: "short", category: "vocab", instruction: "다음 뜻에 알맞은 영어 단어를 쓰시오.", points: 1, guide: "" },
];

export const TYPE_MAP: Record<string, QuestionTypeDef> = Object.fromEntries(
  QUESTION_TYPES.map((t) => [t.code, t]),
);

export function typeLabel(code: string) {
  return TYPE_MAP[code]?.label ?? code;
}

export const DIFFICULTY_LABELS = ["", "하", "중하", "중", "중상", "상"] as const;

/** 실전 모의고사(독해 18~45번) 구성 */
export const MOCK_EXAM_SLOTS: { no: number; type: string }[] = [
  { no: 18, type: "purpose" },
  { no: 19, type: "mood" },
  { no: 20, type: "claim" },
  { no: 21, type: "implication" },
  { no: 22, type: "gist" },
  { no: 23, type: "topic" },
  { no: 24, type: "title" },
  { no: 25, type: "chart" },
  { no: 26, type: "content_match" },
  { no: 27, type: "notice" },
  { no: 28, type: "notice" },
  { no: 29, type: "grammar" },
  { no: 30, type: "vocabulary" },
  { no: 31, type: "blank" },
  { no: 32, type: "blank" },
  { no: 33, type: "blank" },
  { no: 34, type: "blank" },
  { no: 35, type: "irrelevant" },
  { no: 36, type: "order" },
  { no: 37, type: "order" },
  { no: 38, type: "insertion" },
  { no: 39, type: "insertion" },
  { no: 40, type: "summary" },
  { no: 41, type: "long_title" },
  { no: 42, type: "long_vocab" },
  { no: 43, type: "set_order" },
  { no: 44, type: "set_reference" },
  { no: 45, type: "set_content" },
];

/** 실전 배점: 독해 28문항 63점 (3점 7문항) */
export const MOCK_THREE_POINT_NOS = new Set([21, 29, 33, 34, 37, 39, 42]);
export const MOCK_READING_MAX = 63;

/** 절대평가 등급 (100점 환산) */
export function gradeFromScore100(score: number) {
  const cut = [90, 80, 70, 60, 50, 40, 30, 20];
  for (let i = 0; i < cut.length; i++) if (score >= cut[i]) return i + 1;
  return 9;
}

export const CHOICE_MARKS = ["①", "②", "③", "④", "⑤"];

/** 번호만 고르는 선택지(어법·삽입 등)는 번호를 한 번만 보여 주도록 빈 글자로 */
export function choiceText(ch: string, i: number) {
  const t = ch.trim();
  return t === CHOICE_MARKS[i] || t === String(i + 1) ? "" : ch;
}
