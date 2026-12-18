import type { SeedPassage, SeedQuestion } from "./types";

/** 장문·복합 장문 공유 지문 */
export const SET_PASSAGES_A: SeedPassage[] = [
  {
    id: "sp-long-01",
    title: "The Spotlight Effect",
    grade: "고2",
    body: `Imagine walking into a classroom wearing a T-shirt with a large, embarrassing picture of a cartoon character on it. You would probably feel that everyone was staring at you. In a well-known study, researchers asked college students to do exactly this. The students who wore the shirt were then asked to estimate how many of their classmates had noticed it. On average, they guessed about half. In fact, only around a quarter of the classmates had <ua>noticed</ua> the shirt at all.

Psychologists call this tendency the "spotlight effect": we <ub>overestimate</ub> how much other people pay attention to our appearance and behavior. The reason is simple. Each of us is at the center of our own world, so our own actions feel highly <uc>visible</uc> to us. We assume that others see us as clearly as we see ourselves. But other people are busy being the center of their own worlds. They are thinking about their own clothes, their own mistakes, and their own worries.

Understanding the spotlight effect can be <ud>frightening</ud>. Many people avoid speaking up in class, trying a new hairstyle, or joining a team because they fear that every small mistake will be remembered. Yet most of those mistakes go <ue>unnoticed</ue>, and those that are noticed are quickly forgotten. Knowing this, we can worry less about how we look and focus more on what we want to do.`,
    translation:
      "크고 민망한 만화 캐릭터 그림이 그려진 티셔츠를 입고 교실에 들어간다고 상상해 보라. 아마 모두가 당신을 쳐다보고 있다고 느낄 것이다. 잘 알려진 한 연구에서 연구자들은 대학생들에게 바로 이렇게 하도록 요청했다. 그 셔츠를 입은 학생들은 반 친구 중 몇 명이 그것을 알아차렸는지 추정해 보라는 요청을 받았다. 평균적으로 그들은 절반 정도라고 추측했다. 실제로는 반 친구 중 약 4분의 1만이 그 셔츠를 (a) 알아차렸다.\n\n심리학자들은 이런 경향을 '스포트라이트 효과'라고 부른다. 우리는 다른 사람들이 우리의 외모와 행동에 주의를 기울이는 정도를 (b) 과대평가한다. 이유는 간단하다. 우리 각자는 자기 세계의 중심에 있으므로 자신의 행동이 스스로에게 매우 (c) 잘 보이는 것처럼 느껴진다. 우리는 다른 사람들도 우리가 자신을 보는 것만큼 분명하게 우리를 본다고 가정한다. 하지만 다른 사람들은 자기 세계의 중심이 되느라 바쁘다. 그들은 자신의 옷, 자신의 실수, 자신의 걱정을 생각하고 있다.\n\n스포트라이트 효과를 이해하는 것은 (d) (→ 해방감을 줄) 수 있다. 많은 사람들이 작은 실수 하나하나가 기억될까 두려워 수업 시간에 발표하거나 새로운 헤어스타일을 시도하거나 팀에 들어가는 것을 피한다. 그러나 그런 실수 대부분은 (e) 눈에 띄지 않고, 눈에 띈 것도 금방 잊힌다. 이것을 알면 우리는 어떻게 보일지 덜 걱정하고 하고 싶은 일에 더 집중할 수 있다.",
    vocab: [
      { word: "estimate", meaning: "추정하다" },
      { word: "overestimate", meaning: "과대평가하다" },
      { word: "go unnoticed", meaning: "눈에 띄지 않다" },
    ],
  },
  {
    id: "sp-set-01",
    title: "The Forgotten Sugar",
    grade: "고1",
    body: "",
    parts: [
      {
        label: "A",
        text: `Mina had been preparing for the city's youth baking contest for weeks. On the morning of the contest, she carefully packed her ingredients and her grandmother's old recipe book, which had been passed down in her family for three generations. When <ua>she</ua> arrived at the community center, the room was already full of nervous young bakers.`,
      },
      {
        label: "B",
        text: `Mina thanked the girl again and again. During the contest, <ub>she</ub> baked her grandmother's lemon cake while the girl, whose name was Yuna, made a chocolate tart. When the results were announced, Yuna won first prize, and Mina came in second. Instead of feeling disappointed, Mina ran over and hugged Yuna. "You deserved it," she said, "and I couldn't have finished without you."`,
      },
      {
        label: "C",
        text: `As she unpacked, Mina's heart sank. She had forgotten the sugar. Without it, her cake would be a disaster, and there was no time to go home. A girl at the next table noticed <uc>her</uc> pale face and asked what was wrong. When Mina explained, the girl smiled and handed her a bag of sugar. "I always bring extra," <ud>she</ud> said. "Take as much as you need."`,
      },
      {
        label: "D",
        text: `Years later, the two girls opened a small bakery together. On its wall hangs a framed photo of that day, showing two teenagers holding a second-prize ribbon and a first-prize trophy. Whenever customers ask about the photo, Mina smiles, and <ue>she</ue> tells them the story of the forgotten sugar.`,
      },
    ],
    translation:
      "(A) 미나는 몇 주 동안 시 청소년 제빵 대회를 준비해 왔다. 대회 날 아침, 그녀는 재료와 3대째 집안에 전해 내려온 할머니의 오래된 요리책을 조심스럽게 챙겼다. (a) 그녀(미나)가 주민 센터에 도착했을 때 방은 이미 긴장한 어린 제빵사들로 가득했다.\n(C) 짐을 풀면서 미나는 가슴이 철렁했다. 설탕을 잊고 온 것이다. 설탕 없이는 케이크가 엉망이 될 것이고 집에 다녀올 시간도 없었다. 옆 테이블의 한 소녀가 (c) 그녀(미나)의 창백한 얼굴을 보고 무슨 일인지 물었다. 미나가 설명하자 소녀는 웃으며 설탕 한 봉지를 건넸다. '난 항상 여분을 가지고 다녀. 필요한 만큼 가져가.'라고 (d) 그녀(유나)가 말했다.\n(B) 미나는 그 소녀에게 몇 번이고 고맙다고 했다. 대회 동안 (b) 그녀(미나)는 할머니의 레몬 케이크를 구웠고, 이름이 유나인 그 소녀는 초콜릿 타르트를 만들었다. 결과가 발표되자 유나가 1등, 미나가 2등을 했다. 실망하는 대신 미나는 달려가 유나를 껴안았다. '넌 상 받을 자격이 있어. 너 없었으면 난 끝내지도 못했을 거야.'\n(D) 몇 년 후 두 소녀는 함께 작은 빵집을 열었다. 빵집 벽에는 그날의 사진이 액자에 걸려 있는데, 2등 리본과 1등 트로피를 든 두 십 대가 담겨 있다. 손님들이 그 사진에 대해 물을 때마다 미나는 미소 지으며 (e) 그녀(미나)가 잊어버린 설탕 이야기를 들려준다.",
    vocab: [
      { word: "ingredient", meaning: "재료" },
      { word: "pass down", meaning: "물려주다" },
      { word: "one's heart sinks", meaning: "가슴이 철렁하다" },
    ],
  },
];

export const SET_QUESTIONS_A: SeedQuestion[] = [
  {
    id: "s-long-title-01",
    type: "long_title",
    difficulty: 3,
    grade: "고2",
    passageRef: "sp-long-01",
    content: {
      choices: [
        "Why We Feel Watched More Than We Are",
        "How to Choose Clothes That Impress Others",
        "The Dangers of Ignoring Other People's Opinions",
        "Cartoon Characters as a Tool for Learning",
        "Classroom Rules Every Student Should Follow",
      ],
    },
    answer: { type: "choice", value: 1 },
    rationale:
      "실제보다 다른 사람들이 자신을 더 많이 본다고 느끼는 '스포트라이트 효과'를 실험과 함께 설명하고, 이를 알면 덜 걱정할 수 있다고 말하는 글이다.",
  },
  {
    id: "s-long-vocab-01",
    type: "long_vocab",
    difficulty: 4,
    grade: "고2",
    passageRef: "sp-long-01",
    content: { choices: ["(a)", "(b)", "(c)", "(d)", "(e)"] },
    answer: { type: "choice", value: 4 },
    rationale:
      "뒤에서 실수는 대부분 눈에 띄지 않고 잊히므로 덜 걱정하고 하고 싶은 일에 집중할 수 있다고 했다. 따라서 스포트라이트 효과를 이해하는 것은 두려운(frightening) 것이 아니라 해방감을 주는(freeing) 것이다.",
  },
  {
    id: "s-set-order-01",
    type: "set_order",
    difficulty: 2,
    grade: "고1",
    passageRef: "sp-set-01",
    content: { choices: ["(B) - (D) - (C)", "(C) - (B) - (D)", "(C) - (D) - (B)", "(D) - (B) - (C)", "(D) - (C) - (B)"] },
    answer: { type: "choice", value: 2 },
    rationale:
      "(A) 대회장 도착 → (C) 짐을 풀다 설탕을 잊은 것을 알고 옆자리 소녀가 설탕을 줌 → (B) 그 소녀(the girl)에게 고마워하고 대회 결과 → (D) 몇 년 후 함께 빵집을 엶.",
  },
  {
    id: "s-set-ref-01",
    type: "set_reference",
    difficulty: 2,
    grade: "고1",
    passageRef: "sp-set-01",
    content: { choices: ["(a)", "(b)", "(c)", "(d)", "(e)"] },
    answer: { type: "choice", value: 4 },
    rationale: "(d)는 '난 항상 여분을 가지고 다녀'라고 말한 옆 테이블의 소녀 Yuna를, 나머지는 모두 Mina를 가리킨다.",
  },
  {
    id: "s-set-content-01",
    type: "set_content",
    difficulty: 2,
    grade: "고1",
    passageRef: "sp-set-01",
    content: {
      choices: [
        "Mina는 할머니의 오래된 요리책을 챙겨 갔다.",
        "Mina는 대회장에서 짐을 풀다가 설탕이 없는 것을 알았다.",
        "Yuna는 항상 여분의 재료를 가지고 다닌다고 말했다.",
        "Mina는 대회에서 1등을 차지했다.",
        "두 사람은 몇 년 후 함께 빵집을 열었다.",
      ],
    },
    answer: { type: "choice", value: 4 },
    rationale: "결과 발표에서 Yuna가 1등, Mina는 2등을 했다(Yuna won first prize, and Mina came in second).",
  },
  {
    id: "s-atmos-01",
    type: "atmosphere",
    difficulty: 1,
    grade: "중3",
    passage: {
      body: `The last fishing boat drifted slowly into the harbor as the sun sank behind the hills. The water, smooth as glass, reflected the pink and orange sky. A few seagulls circled lazily above the docks, calling to one another now and then. On the shore, an old man sat on an overturned bucket, mending his net without hurry. Somewhere in the town, a bell rang softly for the evening, and the smell of grilled fish drifted from an open kitchen window. Nobody seemed to be in a rush to go anywhere. The whole town seemed to be breathing out at the end of a long day.`,
      translation:
        "해가 언덕 너머로 지면서 마지막 고깃배가 천천히 항구로 흘러들어 왔다. 유리처럼 잔잔한 물은 분홍빛과 주황빛 하늘을 비추었다. 갈매기 몇 마리가 부두 위를 느긋하게 맴돌며 이따금 서로를 불렀다. 물가에서는 한 노인이 뒤집어 놓은 양동이에 앉아 서두르지 않고 그물을 손질하고 있었다. 마을 어딘가에서 저녁 종이 부드럽게 울렸고, 열린 부엌 창문에서 생선 굽는 냄새가 흘러나왔다. 아무도 어디론가 서둘러 가는 것 같지 않았다. 마을 전체가 긴 하루의 끝에 숨을 내쉬고 있는 듯했다.",
    },
    content: {
      choices: ["calm and peaceful", "tense and urgent", "lively and festive", "gloomy and depressing", "mysterious and scary"],
    },
    answer: { type: "choice", value: 1 },
    rationale: "잔잔한 물, 느긋하게 나는 갈매기, 서두르지 않는 노인, 부드러운 종소리 등 평화롭고 고요한 저녁 항구를 묘사한다.",
    vocab: [
      { word: "drift", meaning: "떠가다, 흘러가다" },
      { word: "mend", meaning: "수선하다" },
    ],
  },
];
