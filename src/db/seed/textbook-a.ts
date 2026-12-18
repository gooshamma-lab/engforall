import type { SeedPassage, SeedQuestion } from "./types";

/**
 * 샘플 교재 (자체 제작). 실제 출판사 교과서는 저작권 확인 후 관리자 화면에서 등록한다.
 */
export const SAMPLE_TEXTBOOKS = [
  { id: "tb-sample-h1", publisher: "EnQ 자체 제작", title: "샘플 교재 고1 영어", grade: "고1", year: 2026, sortOrder: 0 },
  { id: "tb-sample-m2", publisher: "EnQ 자체 제작", title: "샘플 교재 중2 영어", grade: "중2", year: 2026, sortOrder: 1 },
];

export const SAMPLE_UNITS = [
  { id: "tu-h1-1", textbookId: "tb-sample-h1", order: 1, title: "Lesson 1. Small Habits, Big Changes" },
  { id: "tu-h1-2", textbookId: "tb-sample-h1", order: 2, title: "Lesson 2. The Colors of the Sky" },
  { id: "tu-m2-1", textbookId: "tb-sample-m2", order: 1, title: "Lesson 1. A Special Trip" },
];

const L1 = `Most people believe that big changes require big actions. If they want to get healthier, they sign up for an expensive gym membership and promise to work out every day. However, such plans often fail within a few weeks. A more effective approach is to focus on small habits. Imagine improving by just one percent every day. At first, the change is so small that you can hardly notice it. But over a year, those tiny improvements add up, and you end up nearly thirty-eight times better than when you started. The key is to make new habits easy to start. For example, if you want to read more, begin by reading just one page before bed. If you want to exercise, put on your running shoes right after you wake up. Once these small actions become automatic, you can gradually build on them. Remember that success is not a single giant leap but the result of many small steps taken every day.`;

const L2 = `Have you ever wondered why the sky is blue? Sunlight looks white, but it is actually a mixture of all the colors of the rainbow. Each color travels as a wave, and the waves have different lengths. Red light has the longest waves, while blue and violet light have much shorter ones. When sunlight enters the atmosphere, it hits tiny gas molecules in the air. These molecules scatter short waves much more strongly than long ones, so blue light is spread across the whole sky. That is why we see blue wherever we look. But why isn't the sky violet, since violet waves are even shorter? Part of the reason is that our eyes are more sensitive to blue than to violet. At sunset, the situation changes. Sunlight has to travel through much more air to reach us, and most of the blue light is scattered away before it arrives. The longer red and orange waves are what remain, painting the evening sky in warm colors.`;

const M1 = `Last summer, my family took a trip to Jeju Island. On the first day, we climbed Hallasan. It was much harder than I expected, but the view from the top was amazing. I took a lot of pictures to show my friends. The next day, we visited a small village by the sea. There, we met a haenyeo, a woman diver who catches seafood without any special equipment. She told us that she had been diving for more than forty years. I was surprised that she could hold her breath for such a long time. Before we left, she gave us some fresh sea urchins. It was the most delicious food I have ever eaten. I will never forget this trip.`;

export const TEXTBOOK_PASSAGES: SeedPassage[] = [
  {
    id: "tp-h1-1",
    title: "Small Habits, Big Changes",
    textbookUnitId: "tu-h1-1",
    grade: "고1",
    body: L1,
    translation:
      "대부분의 사람들은 큰 변화에는 큰 행동이 필요하다고 믿는다. 더 건강해지고 싶으면 비싼 헬스장 회원권을 끊고 매일 운동하겠다고 약속한다. 그러나 그런 계획은 몇 주 안에 실패하는 경우가 많다. 더 효과적인 방법은 작은 습관에 집중하는 것이다. 매일 1퍼센트씩만 나아진다고 상상해 보라. 처음에는 변화가 너무 작아서 거의 알아차릴 수 없다. 하지만 1년 동안 그 작은 향상이 쌓여 시작할 때보다 거의 38배 나아지게 된다. 핵심은 새로운 습관을 시작하기 쉽게 만드는 것이다. 예를 들어 책을 더 읽고 싶다면 자기 전에 딱 한 페이지 읽는 것부터 시작하라. 운동하고 싶다면 일어나자마자 운동화를 신어라. 이 작은 행동들이 자동으로 이루어지게 되면 그 위에 점점 더 쌓아 갈 수 있다. 성공은 한 번의 거대한 도약이 아니라 매일 내딛는 많은 작은 걸음의 결과라는 것을 기억하라.",
    vocab: [
      { word: "membership", meaning: "회원 자격" },
      { word: "add up", meaning: "쌓이다, 합산되다" },
      { word: "automatic", meaning: "자동적인, 무의식적인" },
      { word: "leap", meaning: "도약" },
    ],
  },
  {
    id: "tp-h1-2",
    title: "The Colors of the Sky",
    textbookUnitId: "tu-h1-2",
    grade: "고1",
    body: L2,
    translation:
      "하늘이 왜 파란지 궁금했던 적이 있는가? 햇빛은 하얗게 보이지만 사실 무지개의 모든 색이 섞인 것이다. 각 색은 파동으로 이동하고, 그 파동들은 길이가 다르다. 빨간빛은 파장이 가장 길고 파란빛과 보랏빛은 훨씬 짧다. 햇빛이 대기에 들어오면 공기 중의 아주 작은 기체 분자와 부딪힌다. 이 분자들은 짧은 파동을 긴 파동보다 훨씬 강하게 산란시키므로 파란빛이 하늘 전체에 퍼진다. 그래서 어디를 보든 파란색이 보이는 것이다. 그런데 보랏빛 파장이 더 짧은데 왜 하늘은 보라색이 아닐까? 이유 중 하나는 우리 눈이 보라색보다 파란색에 더 민감하기 때문이다. 해 질 녘에는 상황이 바뀐다. 햇빛이 우리에게 닿으려면 훨씬 더 많은 공기를 지나야 해서, 파란빛 대부분은 도착하기 전에 흩어져 버린다. 남는 것은 더 긴 빨간색과 주황색 파동이며, 이것이 저녁 하늘을 따뜻한 색으로 물들인다.",
    vocab: [
      { word: "atmosphere", meaning: "대기" },
      { word: "molecule", meaning: "분자" },
      { word: "scatter", meaning: "흩뿌리다, 산란시키다" },
      { word: "sensitive", meaning: "민감한" },
    ],
  },
  {
    id: "tp-m2-1",
    title: "A Special Trip",
    textbookUnitId: "tu-m2-1",
    grade: "중2",
    body: M1,
    translation:
      "지난여름 우리 가족은 제주도로 여행을 갔다. 첫날 우리는 한라산에 올랐다. 예상보다 훨씬 힘들었지만 정상에서 본 경치는 놀라웠다. 나는 친구들에게 보여 주려고 사진을 많이 찍었다. 다음 날 우리는 바닷가의 작은 마을을 방문했다. 그곳에서 특별한 장비 없이 해산물을 잡는 여성 잠수부인 해녀를 만났다. 그녀는 40년 넘게 물질을 해 왔다고 말했다. 나는 그녀가 그렇게 오래 숨을 참을 수 있다는 것에 놀랐다. 떠나기 전에 그녀는 우리에게 신선한 성게를 주었다. 그것은 내가 먹어 본 음식 중 가장 맛있었다. 나는 이 여행을 절대 잊지 못할 것이다.",
    vocab: [
      { word: "expect", meaning: "예상하다" },
      { word: "equipment", meaning: "장비" },
      { word: "hold one's breath", meaning: "숨을 참다" },
      { word: "sea urchin", meaning: "성게" },
    ],
  },
];

const n = (s: string) => s; // 가독성용

export const TEXTBOOK_QUESTIONS: SeedQuestion[] = [
  // ── 고1 Lesson 1 ──
  {
    id: "n-h1-1-blank",
    type: "blank",
    category: "naesin",
    difficulty: 2,
    grade: "고1",
    passageRef: "tp-h1-1",
    textbookUnitId: "tu-h1-1",
    content: {
      passage: L1.replace("the result of many small steps taken every day", "<blank>"),
      choices: [
        "the result of many small steps taken every day",
        "a gift given only to talented people",
        "a goal that requires expensive equipment",
        "something that happens purely by chance",
        "the reward for working out every day",
      ],
    },
    answer: { type: "choice", value: 1 },
    rationale: "매일 1%씩의 작은 향상이 쌓여 큰 변화가 된다는 글이므로, 성공은 거대한 도약이 아니라 '매일 내딛는 작은 걸음의 결과'이다.",
  },
  {
    id: "n-h1-1-grammar",
    type: "grammar",
    category: "naesin",
    difficulty: 3,
    grade: "고1",
    passageRef: "tp-h1-1",
    textbookUnitId: "tu-h1-1",
    grammarPointId: "g-sentence",
    content: {
      passage: L1.replace("promise to work out", "promise <u1>to work out</u1>")
        .replace("Imagine improving", "Imagine <u2>improving</u2>")
        .replace("the change is so small", "the change is <u3>so</u3> small")
        .replace("easy to start", "easy <u4>to start</u4>")
        .replace("become automatic", "become <u5>automatically</u5>"),
      choices: ["①", "②", "③", "④", "⑤"],
    },
    answer: { type: "choice", value: 5 },
    rationale:
      "⑤ become은 보어로 형용사를 취하므로 automatically(부사)가 아니라 automatic이 되어야 한다. ① promise + to부정사 ② imagine + 동명사 ③ so ~ that 구문 ④ make + 목적어 + 형용사(easy) + to부정사(부사적 용법)",
  },
  {
    id: "n-h1-1-fix",
    type: "grammar_fix",
    category: "naesin",
    difficulty: 3,
    grade: "고1",
    passageRef: "tp-h1-1",
    textbookUnitId: "tu-h1-1",
    grammarPointId: "g-gerund",
    content: {
      passage: L1.replace("promise to work out", "promise <u1>to work out</u1>")
        .replace("Imagine improving", "Imagine <u2>to improve</u2>")
        .replace("the change is so small", "the change is <u3>so</u3> small")
        .replace("easy to start", "easy <u4>to start</u4>")
        .replace("right after you wake up", "right after you <u5>wake up</u5>"),
      blankLabels: ["틀린 곳 번호", "바르게 고친 형태"],
    },
    answer: { type: "text", values: [["2", "②"], ["improving"]] },
    rationale: "imagine은 동명사를 목적어로 취하는 동사이므로 ② to improve → improving.",
  },
  {
    id: "n-h1-1-summary",
    type: "summary_write",
    category: "naesin",
    difficulty: 3,
    grade: "고1",
    passageRef: "tp-h1-1",
    textbookUnitId: "tu-h1-1",
    content: {
      given: {
        text: "Instead of trying to make big changes at once, it is more effective to build <blankA> habits that are <blankB> to start and improve a little every day.",
      },
      givenPosition: "bottom",
      blankLabels: ["(A)", "(B)"],
    },
    answer: { type: "text", values: [["small", "tiny"], ["easy"]] },
    rationale: "(A) 본문의 focus on small habits → small (B) make new habits easy to start → easy",
  },
  {
    id: "n-h1-1-arrange",
    type: "arrange",
    category: "naesin",
    difficulty: 2,
    grade: "고1",
    passageRef: "tp-h1-1",
    textbookUnitId: "tu-h1-1",
    grammarPointId: "g-inf-usage",
    content: {
      instruction: "다음 우리말과 같은 뜻이 되도록 주어진 말을 바르게 배열하시오.",
      given: { label: "우리말", text: "핵심은 새로운 습관을 시작하기 쉽게 만드는 것이다." },
      wordBank: ["easy", "The key", "to start", "is", "new habits", "to make"],
    },
    answer: { type: "text", values: [["The key is to make new habits easy to start."]] },
    rationale: "주어 The key + is + 보어(to make) + 목적어 new habits + 목적격보어 easy + to start(형용사를 수식하는 부사적 용법)",
  },
  {
    id: "n-h1-1-cond",
    type: "cond_writing",
    category: "naesin",
    difficulty: 4,
    grade: "고1",
    passageRef: "tp-h1-1",
    textbookUnitId: "tu-h1-1",
    grammarPointId: "g-gerund",
    content: {
      given: { label: "우리말", text: "만약 네가 책을 더 읽고 싶다면, 자기 전에 딱 한 페이지를 읽는 것부터 시작해라." },
      conditions: [
        "if로 시작하는 조건절을 쓸 것",
        "begin by + 동명사 표현을 사용할 것",
        "before bed를 사용할 것",
        "명령문으로 쓸 것",
      ],
    },
    answer: {
      type: "essay",
      model: "If you want to read more, begin by reading just one page before bed.",
      rubric: "if 조건절 1점, begin by + 동명사 2점, before bed 1점, 어순·철자 1점 (총 5점). just는 생략해도 감점 없음.",
      keywords: ["if you want to read more", "begin by reading", "before bed"],
    },
    rationale: "begin by -ing: ~하는 것으로 시작하다. 조건절의 동사는 현재형(want)을 쓰고, 주절은 동사원형으로 시작하는 명령문이다.",
  },
  // ── 고1 Lesson 2 ──
  {
    id: "n-h1-2-topic",
    type: "topic",
    category: "naesin",
    difficulty: 2,
    grade: "고1",
    passageRef: "tp-h1-2",
    textbookUnitId: "tu-h1-2",
    content: {
      choices: [
        "why the sky looks blue in the day and red at sunset",
        "how rainbows are formed after rain",
        "the dangers of looking directly at the sun",
        "the reason our eyes cannot see violet",
        "how scientists measure the length of light waves",
      ],
    },
    answer: { type: "choice", value: 1 },
    rationale: "기체 분자가 짧은 파장(파란빛)을 더 많이 산란시켜 낮 하늘이 파랗고, 해 질 녘에는 파란빛이 흩어져 붉게 보이는 원리를 설명한다.",
  },
  {
    id: "n-h1-2-summary",
    type: "summary_write",
    category: "naesin",
    difficulty: 4,
    grade: "고1",
    passageRef: "tp-h1-2",
    textbookUnitId: "tu-h1-2",
    content: {
      given: {
        text: "Gas molecules in the air <blankA> short light waves more strongly than long ones, so the sky looks blue; at sunset, only the <blankB> red and orange waves remain.",
      },
      givenPosition: "bottom",
      blankLabels: ["(A)", "(B)"],
    },
    answer: { type: "text", values: [["scatter"], ["longer", "long"]] },
    rationale: "(A) These molecules scatter short waves ... → scatter (B) The longer red and orange waves are what remain → longer",
  },
  {
    id: "n-h1-2-arrange",
    type: "arrange",
    category: "naesin",
    difficulty: 3,
    grade: "고1",
    passageRef: "tp-h1-2",
    textbookUnitId: "tu-h1-2",
    grammarPointId: "g-comparison",
    content: {
      instruction: "다음 우리말과 같은 뜻이 되도록 주어진 말을 바르게 배열하시오.",
      given: { label: "우리말", text: "우리 눈은 보라색보다 파란색에 더 민감하다." },
      wordBank: ["than to violet", "our eyes", "to blue", "more sensitive", "are"],
    },
    answer: { type: "text", values: [["Our eyes are more sensitive to blue than to violet."]] },
    rationale: "be sensitive to(~에 민감하다)의 비교급: be more sensitive to A than to B.",
  },
  // ── 중2 Lesson 1 ──
  {
    id: "n-m2-1-content",
    type: "content_match",
    category: "naesin",
    difficulty: 1,
    grade: "중2",
    passageRef: "tp-m2-1",
    textbookUnitId: "tu-m2-1",
    content: {
      instruction: "윗글의 내용과 일치하지 않는 것은?",
      choices: [
        "글쓴이는 지난여름 가족과 제주도에 갔다.",
        "한라산 등반은 예상보다 쉬웠다.",
        "글쓴이는 바닷가 마을에서 해녀를 만났다.",
        "해녀는 40년 넘게 물질을 해 왔다.",
        "해녀는 글쓴이 가족에게 성게를 주었다.",
      ],
    },
    answer: { type: "choice", value: 2 },
    rationale: "It was much harder than I expected → 예상보다 훨씬 힘들었다.",
  },
  {
    id: "n-m2-1-grammar",
    type: "grammar_choice",
    category: "naesin",
    difficulty: 2,
    grade: "중2",
    passageRef: "tp-m2-1",
    textbookUnitId: "tu-m2-1",
    grammarPointId: "g-tense-perfect",
    content: {
      instruction: "다음 빈칸에 들어갈 말로 알맞은 것은?",
      passage: n("It was the most delicious food I <blank> ever eaten."),
      choices: ["have", "has", "had", "am", "was"],
    },
    answer: { type: "choice", value: 1 },
    rationale: "최상급 + 관계절에서 '지금까지 ~해 본 것 중'은 현재완료 have p.p.를 쓴다. 주어가 I이므로 have.",
  },
  {
    id: "n-m2-1-fix",
    type: "grammar_fix",
    category: "naesin",
    difficulty: 2,
    grade: "중2",
    passageRef: "tp-m2-1",
    textbookUnitId: "tu-m2-1",
    grammarPointId: "g-comparison",
    content: {
      passage: M1.replace("On the first day, we climbed", "On the first day, we <u1>climbed</u1>")
        .replace("It was much harder than", "It was <u2>very</u2> harder than")
        .replace("to show my friends", "<u3>to show</u3> my friends")
        .replace("who catches seafood", "<u4>who</u4> catches seafood")
        .replace("the most delicious food", "<u5>the most delicious</u5> food"),
      blankLabels: ["틀린 곳 번호", "바르게 고친 형태"],
    },
    answer: { type: "text", values: [["2", "②"], ["much", "far", "even", "a lot", "still"]] },
    rationale: "비교급을 강조할 때는 very가 아니라 much, far, even, a lot, still을 쓴다.",
  },
];
