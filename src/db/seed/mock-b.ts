import type { SeedQuestion } from "./types";

const ORDER_CHOICES = ["(A) - (C) - (B)", "(B) - (A) - (C)", "(B) - (C) - (A)", "(C) - (A) - (B)", "(C) - (B) - (A)"];
const MARKS = ["①", "②", "③", "④", "⑤"];

/** 모의고사형 샘플 2차 — 모든 지문은 자체 창작 (인물이 나오는 전기문은 가상 인물) */
export const MOCK_B: SeedQuestion[] = [
  {
    id: "s-purpose-02",
    type: "purpose",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Dear Members of the Oakdale City Council,

I am writing as a parent of two children who attend Pinewood Elementary School. Every morning, hundreds of students cross Hillside Road to get to school, but there is no crosswalk or traffic light anywhere near the school gate. Cars often drive fast on this road, and drivers do not always notice the small children waiting at the side. Last week, a boy in my daughter's class was nearly hit by a delivery truck. Many parents now walk their children all the way to the gate because they are afraid. I believe a crosswalk with a traffic signal in front of the school would greatly reduce this danger. I sincerely ask you to consider installing one before the new school year begins.

Sincerely,
Rachel Moore`,
      translation: `Oakdale 시의회 의원님들께,
저는 Pinewood 초등학교에 다니는 두 아이의 부모로서 이 글을 씁니다. 매일 아침 수백 명의 학생이 학교에 가려고 Hillside 로를 건너지만, 교문 근처 어디에도 횡단보도나 신호등이 없습니다. 이 도로에서는 차들이 종종 빠르게 달리고, 운전자들은 길가에서 기다리는 어린아이들을 항상 알아차리지는 못합니다. 지난주에는 제 딸의 반 남자아이가 배달 트럭에 거의 치일 뻔했습니다. 이제 많은 부모가 두려운 마음에 아이들을 교문까지 데려다줍니다. 학교 앞에 신호등이 있는 횡단보도가 생기면 이 위험이 크게 줄어들 것이라고 믿습니다. 새 학년이 시작되기 전에 설치를 검토해 주시기를 진심으로 부탁드립니다.
Rachel Moore 드림`,
    },
    content: {
      choices: [
        "학교 앞 도로 공사 일정을 문의하려고",
        "학교 근처에 횡단보도 설치를 요청하려고",
        "등하교 시간 교통 봉사자를 모집하려고",
        "과속 차량 단속 결과를 보고하려고",
        "새로 생긴 버스 노선을 안내하려고",
      ],
    },
    answer: { type: "choice", value: 2 },
    rationale:
      "학교 앞 도로에 횡단보도와 신호등이 없어 아이들이 위험하다는 사례를 든 뒤, 마지막에 '새 학년이 시작되기 전에 설치를 검토해 달라(I sincerely ask you to consider installing one)'고 요청하므로 ②가 목적이다.",
    vocab: [
      { word: "crosswalk", meaning: "횡단보도" },
      { word: "install", meaning: "설치하다" },
      { word: "sincerely", meaning: "진심으로" },
    ],
  },
  {
    id: "s-mood-02",
    type: "mood",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `The boat left the harbor just after sunrise, and I stood at the front, holding my camera tightly. For years I had dreamed of seeing a humpback whale with my own eyes, and today, the guide had promised, was the perfect season. Every time the boat rose over a wave, I leaned forward, sure that a huge tail would appear at any second. But an hour later, a thick fog rolled in, and the sea turned gray and flat. The guide made several announcements, each one sounding less hopeful than the last. Finally, he told us that the boat would have to return early for safety reasons. I lowered my camera and looked at the empty screen. All the way back to the harbor, I sat in silence, watching the fog swallow the place where the whales were supposed to be.`,
      translation:
        "배는 해가 뜨자마자 항구를 떠났고, 나는 카메라를 꼭 쥔 채 뱃머리에 서 있었다. 수년 동안 나는 혹등고래를 내 눈으로 보는 꿈을 꿔 왔고, 가이드는 오늘이 딱 좋은 시기라고 장담했었다. 배가 파도 위로 솟을 때마다 나는 금방이라도 거대한 꼬리가 나타날 거라 확신하며 몸을 앞으로 내밀었다. 하지만 한 시간 뒤 짙은 안개가 밀려왔고 바다는 잿빛으로 잔잔해졌다. 가이드는 몇 번 안내 방송을 했는데, 매번 전보다 덜 희망적으로 들렸다. 마침내 그는 안전상의 이유로 배가 일찍 돌아가야 한다고 말했다. 나는 카메라를 내리고 텅 빈 화면을 바라보았다. 항구로 돌아오는 내내 나는 고래들이 있어야 할 자리를 안개가 삼키는 것을 보며 말없이 앉아 있었다.",
    },
    content: {
      choices: ["calm → nervous", "bored → curious", "jealous → grateful", "excited → disappointed", "scared → relieved"],
    },
    answer: { type: "choice", value: 4 },
    rationale:
      "고래를 볼 생각에 카메라를 꼭 쥐고 몸을 내밀며 기대했지만(excited), 안개 때문에 배가 일찍 돌아가게 되자 빈 화면을 보며 말없이 앉아 있었으므로 실망했다(disappointed).",
    vocab: [
      { word: "harbor", meaning: "항구" },
      { word: "roll in", meaning: "(안개 등이) 밀려오다" },
      { word: "swallow", meaning: "삼키다" },
    ],
  },
  {
    id: "s-claim-02",
    type: "claim",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `When a child struggles with a difficult puzzle, a broken toy, or an argument with a friend, many parents rush in to fix the problem. It is a natural reaction; no one wants to see their child frustrated or sad. However, every time we step in too quickly, we take away a valuable chance to learn. Children who are allowed to work through their own difficulties discover that frustration is temporary and that effort can change the outcome. They also learn to try different approaches when the first one fails. Of course, parents should protect children from real danger. But small failures — a tower of blocks that keeps falling, a homework problem that takes three tries — are not dangers. They are lessons. Instead of offering solutions right away, parents should wait, ask questions, and let their children find the way out by themselves.`,
      translation:
        "아이가 어려운 퍼즐, 고장 난 장난감, 친구와의 다툼으로 힘들어할 때 많은 부모가 문제를 해결해 주려고 달려든다. 그것은 자연스러운 반응이다. 아무도 자기 아이가 좌절하거나 슬퍼하는 것을 보고 싶지 않다. 하지만 우리가 너무 빨리 개입할 때마다 배울 수 있는 소중한 기회를 빼앗게 된다. 스스로 어려움을 헤쳐 나가도록 허락받은 아이들은 좌절이 일시적이며 노력이 결과를 바꿀 수 있다는 것을 알게 된다. 또한 첫 번째 방법이 실패하면 다른 방법을 시도하는 법을 배운다. 물론 부모는 실제 위험으로부터 아이를 보호해야 한다. 그러나 작은 실패, 즉 계속 무너지는 블록 탑이나 세 번 만에 풀리는 숙제 문제는 위험이 아니다. 그것은 교훈이다. 부모는 곧바로 해결책을 주는 대신 기다리고, 질문하고, 아이가 스스로 길을 찾도록 해야 한다.",
    },
    content: {
      choices: [
        "자녀의 진로는 부모와 함께 결정해야 한다.",
        "아이에게 다양한 경험을 할 기회를 주어야 한다.",
        "아이의 실패를 공개적으로 비판해서는 안 된다.",
        "부모는 자녀의 학업 일정을 꼼꼼히 관리해야 한다.",
        "부모는 아이가 스스로 어려움을 해결하며 실패를 겪도록 해야 한다.",
      ],
    },
    answer: { type: "choice", value: 5 },
    rationale:
      "너무 빨리 개입하면 배움의 기회를 빼앗는다고 지적하고, 마지막 문장에서 '해결책을 주는 대신 기다리고 아이가 스스로 길을 찾게 하라(let their children find the way out by themselves)'고 주장한다. ②는 글의 핵심인 '스스로 해결'을 담지 못한다.",
    vocab: [
      { word: "step in", meaning: "개입하다" },
      { word: "temporary", meaning: "일시적인" },
      { word: "outcome", meaning: "결과" },
    ],
  },
  {
    id: "s-implication-02",
    type: "implication",
    difficulty: 4,
    grade: "고2",
    passage: {
      body: `Ask people what matters most to them, and you will hear familiar answers: family, health, personal growth. Yet if you want to know what someone truly values, their words are not the best evidence. Look instead at how they spend their hours. A person who says that health is a top priority but has not exercised in months, or who talks about family but works late every night, is telling two different stories. Our schedules, unlike our speeches, are not designed to impress anyone. They simply record the choices we make, day after day. In this sense, a calendar is <u>a mirror that never flatters</u>. If you do not like what you see in it, the answer is not to look away but to change the way you spend your time.`,
      translation:
        "사람들에게 무엇이 가장 중요한지 물으면 가족, 건강, 자기 성장 같은 익숙한 대답을 듣게 될 것이다. 그러나 누군가가 진정으로 무엇을 소중히 여기는지 알고 싶다면 그들의 말은 최선의 증거가 아니다. 대신 그들이 시간을 어떻게 보내는지 보라. 건강이 최우선이라고 말하면서 몇 달째 운동하지 않은 사람, 혹은 가족 이야기를 하면서 매일 밤 늦게까지 일하는 사람은 서로 다른 두 이야기를 하고 있는 것이다. 우리의 일정표는 연설과 달리 누군가에게 깊은 인상을 주려고 만들어지지 않는다. 그것은 그저 우리가 날마다 하는 선택을 기록할 뿐이다. 이런 의미에서 달력은 '결코 아첨하지 않는 거울'이다. 그 안에 보이는 것이 마음에 들지 않는다면, 해답은 외면하는 것이 아니라 시간을 쓰는 방식을 바꾸는 것이다.",
    },
    content: {
      choices: [
        "a tool that helps people remember important dates",
        "a record that honestly reveals what people really value",
        "a plan that makes people look busier than they are",
        "a reminder that time passes faster than we expect",
        "a list of goals that people share with others",
      ],
    },
    answer: { type: "choice", value: 2 },
    rationale:
      "말과 달리 일정표는 누군가에게 잘 보이려고 만든 것이 아니라 우리가 실제로 한 선택을 그대로 기록한다고 했다. 따라서 '아첨하지 않는 거울'은 사람들이 진짜 소중히 여기는 것을 정직하게 드러내는 기록을 뜻한다.",
    vocab: [
      { word: "priority", meaning: "우선순위" },
      { word: "impress", meaning: "깊은 인상을 주다" },
      { word: "flatter", meaning: "아첨하다, (실제보다) 돋보이게 하다" },
    ],
  },
  {
    id: "s-gist-02",
    type: "gist",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Many students would rather struggle alone for hours than raise their hand and ask a question. They worry that asking for help will make them look weak or less intelligent than their classmates. But this fear is based on a misunderstanding. People who ask for help when they need it usually learn faster, because they spend less time stuck on the same mistake. Moreover, most people are happy to help; studies show that we tend to like those who ask us for advice, since the request makes us feel trusted and capable. Asking for help, then, is not a confession of failure. It is a practical skill that allows us to grow, and like any skill, it gets easier with practice.`,
      translation:
        "많은 학생들은 손을 들고 질문하느니 차라리 몇 시간이고 혼자 씨름한다. 도움을 청하면 약해 보이거나 반 친구들보다 덜 똑똑해 보일까 봐 걱정하기 때문이다. 하지만 이 두려움은 오해에서 비롯된다. 필요할 때 도움을 청하는 사람은 같은 실수에 갇혀 있는 시간이 적기 때문에 대개 더 빨리 배운다. 게다가 대부분의 사람은 기꺼이 돕는다. 연구에 따르면 우리는 조언을 구하는 사람을 좋아하는 경향이 있는데, 그 요청이 우리가 신뢰받고 유능하다고 느끼게 해 주기 때문이다. 그러니 도움을 청하는 것은 실패의 고백이 아니다. 그것은 우리를 성장하게 하는 실용적인 기술이며, 다른 기술처럼 연습할수록 쉬워진다.",
    },
    content: {
      choices: [
        "혼자 힘으로 해결하는 습관이 자립심을 키운다.",
        "질문을 많이 하는 학생이 성적이 높다.",
        "도움을 요청하는 것은 약점이 아니라 성장을 돕는 능력이다.",
        "다른 사람을 돕는 경험은 자존감을 높인다.",
        "협동 학습은 경쟁 학습보다 효과적이다.",
      ],
    },
    answer: { type: "choice", value: 3 },
    rationale:
      "도움을 청하면 약해 보인다는 두려움은 오해이며, 도움을 청하는 것은 '실패의 고백이 아니라 성장을 가능하게 하는 실용적 기술'이라고 정리하므로 ③이 요지이다.",
    vocab: [
      { word: "would rather A than B", meaning: "B하느니 차라리 A하다" },
      { word: "confession", meaning: "고백" },
      { word: "capable", meaning: "유능한" },
    ],
  },
  {
    id: "s-topic-02",
    type: "topic",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `On a hot summer afternoon, the temperature in a city center can be several degrees higher than in the surrounding countryside. Roads, roofs, and walls absorb sunlight during the day and release the heat slowly, keeping the city warm even at night. One of the simplest ways to fight this problem is to plant more trees. Trees provide shade that keeps surfaces from heating up in the first place. They also release water vapor through their leaves, which cools the air around them much like sweat cools our skin. Studies have found that streets lined with trees can be noticeably cooler at ground level than nearby streets without them. As summers grow hotter, city planners are beginning to see trees not as decoration but as essential equipment.`,
      translation:
        "더운 여름 오후, 도심의 기온은 주변 시골보다 몇 도나 더 높을 수 있다. 도로, 지붕, 벽은 낮 동안 햇빛을 흡수했다가 그 열을 천천히 내보내 밤에도 도시를 따뜻하게 유지한다. 이 문제와 싸우는 가장 간단한 방법 중 하나는 나무를 더 많이 심는 것이다. 나무는 그늘을 드리워 애초에 표면이 뜨거워지지 않게 한다. 또한 잎을 통해 수증기를 내보내는데, 이는 땀이 피부를 식히듯 주변 공기를 식힌다. 연구에 따르면 가로수가 늘어선 거리는 나무가 없는 근처 거리보다 지표면 높이에서 눈에 띄게 시원할 수 있다. 여름이 점점 더워지면서 도시 계획가들은 나무를 장식이 아닌 필수 장비로 보기 시작했다.",
    },
    content: {
      choices: [
        "benefits of planting trees to cool down cities",
        "the dangers of extreme weather for farmers",
        "reasons people move from cities to the countryside",
        "difficulties of growing trees in dry regions",
        "the history of urban planning in Europe",
      ],
    },
    answer: { type: "choice", value: 1 },
    rationale:
      "도심이 더운 이유를 설명한 뒤, 나무가 그늘과 수증기로 도시를 식힌다는 내용과 '나무를 필수 장비로 보기 시작했다'는 결론이 이어지므로 주제는 ①이다.",
    vocab: [
      { word: "absorb", meaning: "흡수하다" },
      { word: "release", meaning: "방출하다" },
      { word: "essential", meaning: "필수적인" },
    ],
  },
  {
    id: "s-title-02",
    type: "title",
    difficulty: 3,
    grade: "고1",
    passage: {
      body: `In the 1920s, a young psychologist noticed something curious while sitting in a busy restaurant. The waiters could remember long, complicated orders without writing anything down, but as soon as the bill was paid, the details seemed to vanish from their minds. Curious, she designed experiments in which people were given simple tasks, some of which were interrupted before they could be finished. Later, participants remembered the interrupted tasks far better than the completed ones. The mind, it seems, holds on to what is incomplete, keeping it active in memory until it is done. This explains why an unfinished assignment can keep popping into your head during dinner, and why simply writing down a plan for finishing it can help you relax.`,
      translation:
        "1920년대에 한 젊은 심리학자가 붐비는 식당에 앉아 있다가 신기한 점을 발견했다. 종업원들은 아무것도 적지 않고도 길고 복잡한 주문을 기억했지만, 계산이 끝나자마자 그 세부 내용이 머릿속에서 사라지는 것 같았다. 호기심이 생긴 그녀는 사람들에게 간단한 과제를 주고 그중 일부는 끝내기 전에 중단시키는 실험을 고안했다. 나중에 참가자들은 끝낸 과제보다 중단된 과제를 훨씬 더 잘 기억했다. 정신은 완료되지 않은 것을 붙잡고, 끝날 때까지 기억 속에서 활성 상태로 유지하는 듯하다. 이것은 끝내지 못한 과제가 저녁 식사 중에도 계속 머릿속에 떠오르는 이유, 그리고 그것을 끝낼 계획을 적어 두기만 해도 마음이 편해지는 이유를 설명해 준다.",
    },
    content: {
      choices: [
        "How to Finish Every Task on Time",
        "Waiters Have the Best Memories",
        "Stop Multitasking, Start Living",
        "Unfinished Business: Why Incomplete Tasks Stay on Our Minds",
        "The Joy of Completing a Difficult Job",
      ],
    },
    answer: { type: "choice", value: 4 },
    rationale:
      "종업원의 사례와 실험을 통해 '정신은 완료되지 않은 일을 붙잡고 기억 속에 유지한다'는 점을 설명하므로 ④가 제목으로 적절하다. ②는 도입 사례에만 해당한다.",
    vocab: [
      { word: "vanish", meaning: "사라지다" },
      { word: "interrupt", meaning: "중단시키다" },
      { word: "pop into one's head", meaning: "문득 떠오르다" },
    ],
  },
  {
    id: "s-chart-02",
    type: "chart",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `The above graph shows how students in Lakeside Town got to school in 2016 and 2026. <u1>In 2016, walking was the most common way of getting to school.</u1> <u2>The percentage of students who took the bus increased from 2016 to 2026, making it the most common way in 2026.</u2> <u3>The percentage of students who walked to school in 2026 was less than half that of 2016.</u3> <u4>The percentage of students who rode a bicycle rose by 5 percentage points over the ten years.</u4> <u5>In both years, the subway was the least common way, with the same percentage.</u5>`,
      translation:
        "위 그래프는 Lakeside 마을 학생들이 2016년과 2026년에 학교에 간 방법을 보여 준다. ① 2016년에는 걷기가 가장 흔한 등교 방법이었다. ② 버스를 탄 학생의 비율은 2016년에서 2026년 사이 증가하여 2026년에 가장 흔한 방법이 되었다. ③ 2026년에 걸어서 등교한 학생의 비율은 2016년의 절반보다 적었다. ④ 자전거를 탄 학생의 비율은 10년 동안 5%p 올랐다. ⑤ 두 해 모두 지하철이 가장 덜 이용된 방법이었고 비율도 같았다.",
    },
    content: {
      chart: {
        type: "bar",
        title: "How Students Get to School in Lakeside Town",
        unit: "%",
        categories: ["Walking", "Bus", "Bicycle", "Car", "Subway"],
        series: [
          { name: "2016", values: [34, 28, 12, 18, 8] },
          { name: "2026", values: [25, 30, 17, 20, 8] },
        ],
      },
      choices: MARKS,
    },
    answer: { type: "choice", value: 3 },
    rationale:
      "2026년 걷기 비율은 25%로, 2016년(34%)의 절반인 17%보다 크다. 따라서 '절반보다 적었다'는 ③이 도표와 일치하지 않는다.",
    vocab: [
      { word: "common", meaning: "흔한" },
      { word: "rise by", meaning: "~만큼 오르다" },
    ],
  },
  {
    id: "s-content-02",
    type: "content_match",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Tomas Varga was born in 1902 in a village in Hungary, the youngest of seven children. His father repaired clocks, and Tomas spent much of his childhood watching him work with tiny gears and springs. At the age of sixteen, he moved to Vienna to study engineering, supporting himself by fixing watches in the evenings. After graduating, he designed a small, lightweight motor that could be used in sewing machines, and his invention quickly became popular across Europe. Despite his success, Varga lived simply and gave much of his income to schools in his hometown. In his later years, he taught mechanics at a technical college, where students remembered him for his patience. He died in 1979, leaving behind more than forty patents.`,
      translation:
        "Tomas Varga는 1902년 헝가리의 한 마을에서 일곱 남매 중 막내로 태어났다. 그의 아버지는 시계를 수리했고, Tomas는 어린 시절 대부분을 아버지가 작은 톱니바퀴와 용수철을 다루는 모습을 지켜보며 보냈다. 16세에 그는 공학을 공부하러 빈으로 갔고, 저녁에는 시계를 고치며 생활비를 벌었다. 졸업 후 그는 재봉틀에 쓰일 수 있는 작고 가벼운 모터를 설계했고, 그의 발명품은 금세 유럽 전역에서 인기를 얻었다. 성공했지만 Varga는 검소하게 살았고 수입의 많은 부분을 고향의 학교들에 기부했다. 말년에는 기술 대학에서 기계학을 가르쳤는데, 학생들은 그를 인내심 있는 사람으로 기억했다. 그는 1979년 40개가 넘는 특허를 남기고 세상을 떠났다.",
    },
    content: {
      instruction: "Tomas Varga에 관한 다음 글의 내용과 일치하지 않는 것은?",
      choices: [
        "일곱 남매 중 막내로 태어났다.",
        "아버지는 시계 공장을 운영했다.",
        "16세에 공학을 공부하러 빈으로 갔다.",
        "재봉틀에 쓰일 수 있는 소형 모터를 설계했다.",
        "수입의 많은 부분을 고향의 학교들에 기부했다.",
      ],
    },
    answer: { type: "choice", value: 2 },
    rationale:
      "'His father repaired clocks'에서 아버지는 시계를 수리하는 사람이었다고 했으므로 '시계 공장을 운영했다'는 ②가 일치하지 않는다. (글 속 인물은 가상의 인물입니다.)",
    vocab: [
      { word: "gear", meaning: "톱니바퀴" },
      { word: "patent", meaning: "특허" },
      { word: "mechanics", meaning: "기계학" },
    ],
  },
  {
    id: "s-notice-02",
    type: "notice",
    difficulty: 1,
    grade: "중3",
    passage: {
      body: `<b>Summer Science Camp for Middle Schoolers</b>
Explore, build, and discover at Brookfield Science Museum!

<b>Dates:</b> July 22 – July 26 (Monday to Friday)
<b>Time:</b> 9:00 a.m. – 3:00 p.m.
<b>Participants:</b> Students in grades 7 to 9 (up to 30 students)

<b>Programs</b>
• Day 1–2: Building simple robots
• Day 3: Chemistry experiments in the lab
• Day 4–5: Designing and launching water rockets

<b>Fee:</b> $150 (lunch included)
• Museum members get a 20% discount.

<b>Registration</b>
• Sign up on the museum's website by July 10.
• No refunds after July 15.

※ Please bring safety glasses. If you do not have them, you can borrow a pair at the front desk.`,
      translation:
        "중학생 여름 과학 캠프 — Brookfield 과학관에서 탐구하고, 만들고, 발견하세요! 날짜: 7월 22일~26일(월~금) / 시간: 오전 9시~오후 3시 / 대상: 7~9학년 학생(최대 30명) / 프로그램: 1~2일차 간단한 로봇 만들기, 3일차 실험실 화학 실험, 4~5일차 물 로켓 설계·발사 / 참가비: 150달러(점심 포함), 과학관 회원 20% 할인 / 등록: 7월 10일까지 과학관 웹사이트에서 신청, 7월 15일 이후 환불 불가 / ※ 보안경을 가져오세요. 없으면 안내 데스크에서 빌릴 수 있습니다.",
    },
    content: {
      instruction: "Summer Science Camp for Middle Schoolers에 관한 다음 안내문의 내용과 일치하는 것은?",
      choices: [
        "주말을 포함해 7일 동안 진행된다.",
        "초등학생도 참가할 수 있다.",
        "첫째 날에는 화학 실험을 한다.",
        "참가비에 점심 식사는 포함되지 않는다.",
        "보안경이 없으면 안내 데스크에서 빌릴 수 있다.",
      ],
    },
    answer: { type: "choice", value: 5 },
    rationale:
      "마지막 줄 'If you do not have them, you can borrow a pair at the front desk.'와 일치한다. ① 월~금 5일, ② 7~9학년, ③ 첫째 날은 로봇 만들기, ④ 점심 포함.",
    vocab: [
      { word: "launch", meaning: "발사하다" },
      { word: "refund", meaning: "환불" },
    ],
  },
  {
    id: "s-notice-03",
    type: "notice",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `<b>Riverside Used Book Market</b>
Give your old books a new home!

<b>When:</b> Saturday, October 18, 10 a.m. – 4 p.m.
<b>Where:</b> Riverside Park
(In case of rain, the event will move to the community center gym.)

<b>Selling Books</b>
• Anyone can sell books by renting a table for $5.
• Each seller may bring up to 50 books.
• Textbooks and magazines are not allowed.

<b>Buying Books</b>
• Entrance is free.
• All books are priced between $1 and $5.

10% of all sales will be donated to the town's children's library.
Reserve a table by calling the community center by October 10.`,
      translation:
        "Riverside 중고 책 장터 — 오래된 책에게 새 집을 찾아 주세요! 일시: 10월 18일 토요일 오전 10시~오후 4시 / 장소: Riverside 공원 (비가 오면 주민센터 체육관으로 옮겨 진행) / 책 판매: 누구나 5달러에 테이블을 빌려 책을 팔 수 있음, 판매자 1인당 최대 50권, 교과서와 잡지는 불가 / 책 구매: 입장 무료, 모든 책은 1~5달러 / 전체 판매 금액의 10%는 마을 어린이 도서관에 기부 / 10월 10일까지 주민센터에 전화해 테이블 예약.",
    },
    content: {
      instruction: "Riverside Used Book Market에 관한 다음 안내문의 내용과 일치하지 않는 것은?",
      choices: [
        "비가 오면 행사가 취소된다.",
        "5달러에 테이블을 빌려 책을 팔 수 있다.",
        "교과서와 잡지는 판매할 수 없다.",
        "입장료는 무료이다.",
        "판매 금액의 10%는 어린이 도서관에 기부된다.",
      ],
    },
    answer: { type: "choice", value: 1 },
    rationale: "비가 오면 행사를 취소하는 것이 아니라 주민센터 체육관으로 옮겨 진행한다(the event will move to the community center gym)고 했으므로 ①이 일치하지 않는다.",
    vocab: [
      { word: "in case of", meaning: "~의 경우에" },
      { word: "donate", meaning: "기부하다" },
      { word: "reserve", meaning: "예약하다" },
    ],
  },
  {
    id: "s-grammar-02",
    type: "grammar",
    difficulty: 3,
    grade: "고2",
    grammarPointId: "g-part-clause",
    passage: {
      body: `Dolphins face a problem that land animals never <u1>have</u1> to think about: they must breathe air, yet they live underwater. If a dolphin fell completely asleep, it could drown. Nature's solution is remarkable. Dolphins sleep with only half of their brain at a time, <u2>keep</u2> the other half awake to control breathing and watch for danger. During this kind of sleep, one eye stays open, and it is usually the eye on the side <u3>where</u3> other members of the group are swimming. After a couple of hours, the two halves switch roles, so that each side of the brain gets the rest <u4>it needs</u4>. Scientists believe that this ability, which <u5>is</u5> also found in some birds, allows animals to rest without losing awareness of their surroundings.`,
      translation:
        "돌고래는 육지 동물은 결코 생각할 필요가 없는 문제에 직면한다. 공기로 숨을 쉬어야 하지만 물속에 산다는 것이다. 돌고래가 완전히 잠들면 익사할 수 있다. 자연의 해결책은 놀랍다. 돌고래는 한 번에 뇌의 절반만 잠들고, 나머지 절반은 깨어 있게 하여 호흡을 조절하고 위험을 경계한다. 이런 잠을 자는 동안 한쪽 눈은 뜨고 있는데, 대개 무리의 다른 구성원들이 헤엄치고 있는 쪽의 눈이다. 두어 시간 뒤 두 반쪽은 역할을 바꾸어 뇌의 양쪽이 각자 필요한 휴식을 얻는다. 과학자들은 일부 새에게서도 발견되는 이 능력이 동물들이 주변에 대한 인식을 잃지 않고 쉴 수 있게 해 준다고 믿는다.",
    },
    content: { choices: MARKS },
    answer: { type: "choice", value: 2 },
    rationale:
      "② 앞 절(Dolphins sleep ...)에 이미 동사가 있고 접속사가 없으므로, 동시 동작을 나타내는 분사구문 keeping이 되어야 한다. ③ the side를 꾸미는 관계부사 where, ④ the rest (that) it needs, ⑤ 선행사 this ability에 맞춘 단수 동사 is는 모두 맞다.",
    vocab: [
      { word: "drown", meaning: "익사하다" },
      { word: "awareness", meaning: "인식, 의식" },
      { word: "surroundings", meaning: "주변 환경" },
    ],
  },
  {
    id: "s-vocab-02",
    type: "vocabulary",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `Most of us believe that having more choices makes us happier. In some situations, however, too many options can be <u1>overwhelming</u1>. In a well-known study, shoppers at a grocery store saw a table offering either six or twenty-four kinds of jam. The larger display attracted more <u2>attention</u2>, but far fewer people actually bought anything. When faced with so many similar options, shoppers found it <u3>easier</u3> to decide and often walked away without choosing. Even those who did buy something tended to feel less <u4>satisfied</u4>, wondering whether another jar might have been better. This suggests that, beyond a certain point, adding more options may <u5>reduce</u5> rather than increase our well-being.`,
      translation:
        "우리 대부분은 선택지가 많을수록 더 행복해진다고 믿는다. 그러나 어떤 상황에서는 너무 많은 선택지가 감당하기 벅찰 수 있다. 잘 알려진 한 연구에서 식료품점 손님들은 6종류 또는 24종류의 잼을 진열한 테이블을 보았다. 더 큰 진열대가 더 많은 관심을 끌었지만 실제로 무언가를 산 사람은 훨씬 적었다. 비슷한 선택지가 너무 많자 손님들은 결정하기가 더 어렵다고 느꼈고 종종 고르지 않고 떠났다. 무언가를 산 사람들조차 다른 병이 더 낫지 않았을까 생각하며 덜 만족하는 경향이 있었다. 이는 어느 지점을 넘어서면 선택지를 늘리는 것이 행복을 높이기보다 오히려 줄일 수 있음을 시사한다.",
    },
    content: { choices: MARKS },
    answer: { type: "choice", value: 3 },
    rationale:
      "선택지가 너무 많아 손님들이 고르지 않고 떠났다는 흐름이므로 결정하기가 '더 어렵다(harder)'고 느꼈다고 해야 한다. ③ easier는 문맥에 맞지 않는다.",
    vocab: [
      { word: "overwhelming", meaning: "압도적인, 감당하기 벅찬" },
      { word: "display", meaning: "진열(대)" },
      { word: "well-being", meaning: "행복, 안녕" },
    ],
  },
  {
    id: "s-blank-03",
    type: "blank",
    difficulty: 4,
    grade: "고2",
    passage: {
      body: `Imagine you have bought a concert ticket for a hundred dollars, but on the day of the show you feel sick and the weather is terrible. Many people would still drag themselves to the concert, reasoning that otherwise the money would be wasted. Yet the money is already gone whether they go or not. Economists call this kind of thinking the sunk cost fallacy: allowing <blank> to influence a decision about the future. A rational decision-maker would ask only one question: "From this point on, which choice will make me better off?" Businesses fall into the same trap when they keep pouring money into failing projects simply because they have already invested so much. Recognizing that past costs cannot be recovered is the first step toward making wiser choices.`,
      translation:
        "100달러짜리 콘서트 표를 샀는데 공연 당일 몸이 아프고 날씨도 끔찍하다고 상상해 보라. 많은 사람들은 가지 않으면 돈이 낭비된다고 생각하며 그래도 억지로 콘서트에 갈 것이다. 하지만 가든 안 가든 돈은 이미 사라졌다. 경제학자들은 이런 사고방식을 매몰 비용의 오류라고 부른다. 즉 더 이상 되찾을 수 없는 비용이 미래에 관한 결정에 영향을 미치게 하는 것이다. 합리적인 의사 결정자는 '지금부터 어떤 선택이 나를 더 나아지게 할까?'라는 질문 하나만 던질 것이다. 기업도 이미 너무 많이 투자했다는 이유만으로 실패하는 사업에 계속 돈을 쏟아부을 때 같은 함정에 빠진다. 지난 비용은 되찾을 수 없다는 것을 인식하는 것이 더 현명한 선택을 하는 첫걸음이다.",
    },
    content: {
      choices: [
        "the opinions of other people",
        "a lack of reliable information",
        "the fear of making new mistakes",
        "costs that can no longer be recovered",
        "unrealistic hopes for the future",
      ],
    },
    answer: { type: "choice", value: 4 },
    rationale:
      "이미 사라진 돈 때문에 아픈 몸으로 콘서트에 가는 예와 '지난 비용은 되찾을 수 없다(past costs cannot be recovered)'는 마지막 문장으로 보아, 매몰 비용의 오류는 '되찾을 수 없는 비용'이 미래 결정에 영향을 미치게 하는 것이다.",
    vocab: [
      { word: "sunk cost", meaning: "매몰 비용" },
      { word: "fallacy", meaning: "오류" },
      { word: "rational", meaning: "합리적인" },
    ],
  },
  {
    id: "s-blank-04",
    type: "blank",
    difficulty: 3,
    grade: "고1",
    passage: {
      body: `When we learn a new word in a foreign language, we often try to memorize its translation in our own language. This works for simple words, but it can be misleading for many others. Words do not exist alone; they come with <blank>. The English word "heavy," for example, can describe not only a box but also traffic, rain, and even a heart. A learner who knows only that "heavy" means "having great weight" might never guess that "heavy rain" is natural while "strong rain" sounds strange to native speakers. For this reason, good language teachers encourage students to learn words in phrases and sentences rather than as isolated items on a list.`,
      translation:
        "외국어로 새 단어를 배울 때 우리는 흔히 모국어 번역을 외우려고 한다. 간단한 단어에는 이 방법이 통하지만, 다른 많은 단어에는 오해를 불러일으킬 수 있다. 단어는 홀로 존재하지 않는다. 함께 나타나기 좋아하는 전형적인 짝을 데리고 온다. 예를 들어 영어 단어 'heavy'는 상자뿐 아니라 교통, 비, 심지어 마음까지 묘사할 수 있다. 'heavy'가 '무게가 많이 나가는'이라는 뜻이라는 것만 아는 학습자는 원어민에게 'heavy rain'은 자연스럽지만 'strong rain'은 이상하게 들린다는 것을 결코 짐작하지 못할 수도 있다. 이런 이유로 좋은 언어 교사들은 학생들에게 단어를 목록 속 고립된 항목이 아니라 구와 문장 속에서 익히라고 권한다.",
    },
    content: {
      choices: [
        "typical partners that they like to appear with",
        "long histories that few people know",
        "fixed meanings that never change",
        "difficult spellings that confuse learners",
        "sounds that are hard to pronounce",
      ],
    },
    answer: { type: "choice", value: 1 },
    rationale:
      "heavy가 traffic, rain 같은 특정 단어와 어울리고 'heavy rain'은 자연스럽지만 'strong rain'은 어색하다는 예시로 보아, 단어는 '함께 쓰이는 전형적인 짝(연어)'과 함께 온다는 ①이 적절하다.",
    vocab: [
      { word: "misleading", meaning: "오해를 불러일으키는" },
      { word: "isolated", meaning: "고립된" },
      { word: "native speaker", meaning: "원어민" },
    ],
  },
  {
    id: "s-irrelevant-02",
    type: "irrelevant",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Sleep is just as important for teenagers as diet and exercise. <n1>During adolescence, the body's internal clock shifts, so teenagers naturally feel sleepy later at night than younger children do. <n2>However, most high schools start early in the morning, which forces students to wake up before their bodies are ready. <n3>Many teenagers also enjoy spending their free time playing sports with friends. <n4>As a result, a large number of students regularly get less than the eight to ten hours of sleep that experts recommend. <n5>Some schools that have moved their start times later have reported better attendance and higher grades.`,
      translation:
        "십 대에게 수면은 식단과 운동만큼 중요하다. ① 청소년기에는 체내 시계가 바뀌어 십 대는 어린아이들보다 밤에 자연스럽게 더 늦게 졸음을 느낀다. ② 그러나 대부분의 고등학교는 아침 일찍 시작하여 학생들이 몸이 준비되기 전에 일어나게 만든다. ③ 많은 십 대는 또한 여가 시간에 친구들과 운동하는 것을 즐긴다. ④ 그 결과 많은 학생이 전문가들이 권하는 8~10시간보다 적게 자는 일이 잦다. ⑤ 등교 시간을 늦춘 일부 학교는 출석률과 성적이 좋아졌다고 보고했다.",
    },
    content: { choices: MARKS },
    answer: { type: "choice", value: 3 },
    rationale: "십 대의 체내 시계와 이른 등교 시간 때문에 수면이 부족하다는 흐름에서, 여가 시간에 친구들과 운동을 즐긴다는 ③은 관계가 없다.",
    vocab: [
      { word: "adolescence", meaning: "청소년기" },
      { word: "internal clock", meaning: "체내 시계" },
      { word: "attendance", meaning: "출석" },
    ],
  },
  {
    id: "s-order-02",
    type: "order",
    difficulty: 3,
    grade: "고1",
    passage: {
      body: "",
      translation:
        "기계식 시계가 발명되기 전에는 대부분의 사람들이 정확한 시각을 알 필요가 거의 없었다. (C) 그들의 하루는 해돋이, 정오, 해질녘 같은 자연 현상에 따라 짜였고, 교회 종소리만으로도 중요한 시간을 알리기에 충분했다. (B) 이것은 18~19세기에 공장이 생기면서 바뀌었다. 공장주들은 수백 명의 노동자가 정확히 같은 순간에 일을 시작하고 멈추어야 했으므로, 시간은 하루의 일부가 아니라 분 단위로 측정되어야 했다. (A) 곧 회중시계와 공공 시계가 곳곳에 퍼졌고, '시간을 지키는 것'은 좋은 노동자의 표시가 되었다. 이렇게 산업은 사람들이 일하는 방식뿐 아니라 시간 자체에 대해 생각하는 방식도 바꾸었다.",
    },
    content: {
      given: { text: "Before the invention of the mechanical clock, most people had little need to know the exact time." },
      orderParts: [
        { label: "A", text: "Soon, pocket watches and public clocks spread everywhere, and being \"on time\" became a sign of a good worker. In this way, industry changed not only how people worked but also how they thought about time itself." },
        { label: "B", text: "This changed when factories appeared in the eighteenth and nineteenth centuries. Factory owners needed hundreds of workers to start and stop at precisely the same moment, so time had to be measured in minutes rather than in parts of the day." },
        { label: "C", text: "Their days were organized by natural events such as sunrise, noon, and sunset, and the ringing of church bells was enough to mark the important hours." },
      ],
      choices: ORDER_CHOICES,
    },
    answer: { type: "choice", value: 5 },
    rationale:
      "정확한 시각이 필요 없었다는 주어진 글 뒤에 그 이유(자연 현상과 종소리로 충분했다)를 설명하는 (C), 이것(This)이 공장의 등장으로 바뀌었다는 (B), 그 결과(Soon) 시계가 퍼지고 시간관이 바뀌었다는 (A)의 순서가 적절하다.",
    vocab: [
      { word: "mechanical", meaning: "기계식의" },
      { word: "precisely", meaning: "정확히" },
      { word: "pocket watch", meaning: "회중시계" },
    ],
  },
  {
    id: "s-order-03",
    type: "order",
    difficulty: 4,
    grade: "고2",
    passage: {
      body: "",
      translation:
        "양파를 썰면 왜 눈물이 날까? (B) 그 답은 화학적 방어 체계에 있다. 양파를 자르면 손상된 세포에서 물질이 나와 서로 섞이며 기체를 만든다. (A) 이 기체는 공기 중으로 떠올라 눈에 닿고, 눈 표면의 수분과 반응한다. 눈은 자극을 감지하고 그것을 씻어 내기 위해 재빨리 눈물을 만든다. (C) 이를 알고 요리사들은 눈물을 피하는 간단한 요령을 개발했는데, 예를 들어 썰기 전에 양파를 차갑게 해 두면 기체가 나오는 속도가 느려진다.",
    },
    content: {
      given: { text: "Why do onions make us cry when we cut them?" },
      orderParts: [
        { label: "A", text: "This gas floats up into the air and reaches our eyes, where it reacts with the moisture on their surface. The eyes sense the irritation and quickly produce tears to wash it away." },
        { label: "B", text: "The answer lies in a chemical defense system. When an onion is cut, its damaged cells release substances that mix together and form a gas." },
        { label: "C", text: "Knowing this, cooks have developed simple tricks to avoid tears, such as chilling onions before cutting them, which slows the release of the gas." },
      ],
      choices: ORDER_CHOICES,
    },
    answer: { type: "choice", value: 2 },
    rationale:
      "질문에 대한 답(The answer)을 제시하며 기체가 생긴다는 (B), 그 기체(This gas)가 눈에 닿아 눈물이 난다는 (A), 이를 알고(Knowing this) 요리사들이 만든 요령을 소개하는 (C)의 순서가 자연스럽다.",
    vocab: [
      { word: "substance", meaning: "물질" },
      { word: "irritation", meaning: "자극, 염증" },
      { word: "chill", meaning: "차갑게 하다" },
    ],
  },
  {
    id: "s-insertion-02",
    type: "insertion",
    difficulty: 3,
    grade: "고1",
    passage: {
      body: `Octopuses are famous for their ability to change color, but the way they do it is surprising. <pos1> Their skin contains thousands of tiny sacs filled with colored pigment, each surrounded by muscles. <pos2> When the muscles pull on a sac, it stretches open and its color spreads across a small area of skin. <pos3> By controlling thousands of these sacs at once, an octopus can produce complex patterns in less than a second. <pos4> Even more remarkable, octopuses appear to be color-blind. <pos5> Scientists are still trying to understand how an animal that cannot see color manages to match its surroundings so well.`,
      translation:
        "문어는 색을 바꾸는 능력으로 유명하지만, 그 방식은 놀랍다. 문어의 피부에는 색소가 든 작은 주머니 수천 개가 있고, 각각은 근육으로 둘러싸여 있다. 근육이 주머니를 당기면 주머니가 늘어나 열리고 그 색이 피부의 작은 부분에 퍼진다. [근육이 이완되면 주머니는 거의 보이지 않는 작은 점으로 다시 줄어든다.] 이런 주머니 수천 개를 한꺼번에 조절해 문어는 1초도 안 되어 복잡한 무늬를 만들어 낼 수 있다. 더 놀라운 것은 문어가 색맹인 것으로 보인다는 점이다. 과학자들은 색을 볼 수 없는 동물이 어떻게 주변 환경과 그토록 잘 어우러지는지 여전히 알아내려 하고 있다.",
    },
    content: {
      given: { text: "When the muscles relax, the sac shrinks back to a tiny dot that is almost invisible." },
      choices: MARKS,
    },
    answer: { type: "choice", value: 3 },
    rationale:
      "근육이 주머니를 당기면 열린다는 문장 바로 뒤에, 반대로 근육이 이완되면(When the muscles relax) 주머니가 줄어든다는 주어진 문장이 와야 한다. 그 뒤에 이 두 동작을 수천 개 조절해 무늬를 만든다는 내용이 이어진다.",
    vocab: [
      { word: "pigment", meaning: "색소" },
      { word: "shrink", meaning: "줄어들다" },
      { word: "color-blind", meaning: "색맹인" },
    ],
  },
  {
    id: "s-insertion-03",
    type: "insertion",
    difficulty: 4,
    grade: "고2",
    passage: {
      body: `For centuries, sailors feared a disease called scurvy, which caused bleeding gums, weakness, and often death on long voyages. <pos1> In 1747, a ship's doctor named James Lind decided to test several popular remedies on sailors suffering from the disease. <pos2> He gave each pair a different treatment, including vinegar, seawater, and citrus fruits. <pos3> Within days, the sailors who had eaten oranges and lemons showed dramatic improvement, while the others did not. <pos4> Although the results were clear, it took the British navy decades to provide citrus juice to all its sailors. <pos5> Today, we know that scurvy is caused by a lack of vitamin C, which citrus fruits contain in large amounts.`,
      translation:
        "수 세기 동안 선원들은 잇몸 출혈, 쇠약, 그리고 긴 항해 중 종종 죽음을 일으키는 괴혈병이라는 병을 두려워했다. 1747년, James Lind라는 선상 의사가 이 병을 앓는 선원들에게 널리 알려진 여러 치료법을 시험해 보기로 했다. [그는 병든 선원 12명을 여섯 쌍으로 나누고 한 가지를 빼고는 식단을 똑같이 유지했다.] 그는 각 쌍에게 식초, 바닷물, 감귤류 과일 등 서로 다른 치료를 했다. 며칠 만에 오렌지와 레몬을 먹은 선원들은 극적으로 좋아졌지만 나머지는 그렇지 않았다. 결과는 분명했지만 영국 해군이 모든 선원에게 감귤 주스를 지급하기까지는 수십 년이 걸렸다. 오늘날 우리는 괴혈병이 비타민 C 부족으로 생기며, 감귤류 과일에 비타민 C가 많이 들어 있다는 것을 안다.",
    },
    content: {
      given: { text: "He divided twelve sick sailors into six pairs and kept their diets the same except for one thing." },
      choices: MARKS,
    },
    answer: { type: "choice", value: 2 },
    rationale:
      "주어진 문장은 선원들을 여섯 쌍(six pairs)으로 나누었다는 내용이므로, 치료법을 시험하기로 했다는 문장 뒤, 그리고 '각 쌍(each pair)'에게 다른 치료를 했다는 문장 앞인 ②에 들어가야 한다.",
    vocab: [
      { word: "voyage", meaning: "항해" },
      { word: "remedy", meaning: "치료법" },
      { word: "citrus", meaning: "감귤류의" },
    ],
  },
  {
    id: "s-summary-02",
    type: "summary",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `Researchers once asked two groups of students to solve a set of puzzles. Afterward, the first group was praised for being smart, while the second group was praised for working hard. Later, both groups were offered a choice between an easy task and a challenging one. Most of the students praised for their intelligence chose the easy task, apparently afraid that failing would prove they were not smart after all. In contrast, the majority of those praised for effort chose the harder task, seeing it as a chance to learn. When the next puzzles became very difficult, the "smart" group gave up more quickly, while the "hard-working" group kept trying.`,
      translation:
        "연구자들이 두 집단의 학생들에게 퍼즐을 풀게 했다. 그 후 첫 번째 집단은 똑똑하다고 칭찬받았고, 두 번째 집단은 열심히 했다고 칭찬받았다. 나중에 두 집단 모두 쉬운 과제와 도전적인 과제 중 하나를 고를 수 있었다. 지능으로 칭찬받은 학생 대부분은 실패하면 자신이 결국 똑똑하지 않다는 것이 드러날까 두려워하는 듯 쉬운 과제를 골랐다. 반면 노력으로 칭찬받은 학생 대다수는 더 어려운 과제를 배움의 기회로 보고 선택했다. 다음 퍼즐이 매우 어려워지자 '똑똑한' 집단은 더 빨리 포기했고 '노력하는' 집단은 계속 시도했다. → 지능으로 칭찬받은 학생들은 도전을 피하는 경향이 있었던 반면, 노력으로 칭찬받은 학생들은 어려운 과제를 기꺼이 떠맡으려 했다.",
    },
    content: {
      given: { text: "Students who were praised for their <blankA> tended to avoid challenges, whereas those praised for their effort were more willing to <blankB> difficult tasks." },
      givenPosition: "bottom",
      choices: ["effort … avoid", "ability … ignore", "patience … accept", "intelligence … take on", "creativity … reject"],
    },
    answer: { type: "choice", value: 4 },
    rationale:
      "(A) 똑똑하다고(smart) 칭찬받은 집단이 쉬운 과제를 골랐으므로 intelligence, (B) 노력으로 칭찬받은 집단은 어려운 과제를 선택했으므로 take on(떠맡다)이 적절하다.",
    vocab: [
      { word: "praise", meaning: "칭찬하다" },
      { word: "apparently", meaning: "보아하니, 겉보기에" },
      { word: "take on", meaning: "(일을) 떠맡다" },
    ],
  },
  {
    id: "s-connector-02",
    type: "connector",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Many people throw away fruit and vegetables that have small spots or unusual shapes. <blankA>, these "ugly" products are usually just as healthy and tasty as perfect-looking ones. Every year, tons of edible food are wasted simply because of how it looks. Some supermarkets have started selling imperfect produce at lower prices to reduce this waste. <blankB>, shoppers can save money while helping the environment.`,
      translation:
        "많은 사람들이 작은 반점이 있거나 모양이 특이한 과일과 채소를 버린다. (A) 하지만 이런 '못난' 농산물은 대개 완벽해 보이는 것만큼 건강에 좋고 맛있다. 매년 수많은 톤의 먹을 수 있는 음식이 단지 겉모습 때문에 버려진다. 일부 슈퍼마켓은 이런 낭비를 줄이기 위해 흠이 있는 농산물을 더 싼 값에 팔기 시작했다. (B) 이렇게 해서 쇼핑객은 환경을 도우면서 돈도 아낄 수 있다.",
    },
    content: {
      choices: [
        "However … On the contrary",
        "Therefore … In this way",
        "However … In this way",
        "For example … Nevertheless",
        "Therefore … On the contrary",
      ],
    },
    answer: { type: "choice", value: 3 },
    rationale:
      "(A) 사람들이 버린다는 내용과 사실은 건강하고 맛있다는 내용이 대조되므로 However, (B) 슈퍼마켓의 판매 방식으로 인한 결과를 설명하므로 In this way가 알맞다.",
    vocab: [
      { word: "edible", meaning: "먹을 수 있는" },
      { word: "produce", meaning: "농산물 (명사)" },
      { word: "imperfect", meaning: "불완전한, 흠이 있는" },
    ],
  },
];
