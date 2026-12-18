import type { SeedQuestion } from "./types";

const ORDER_CHOICES = ["(A) - (C) - (B)", "(B) - (A) - (C)", "(B) - (C) - (A)", "(C) - (A) - (B)", "(C) - (B) - (A)"];
const MARKS = ["①", "②", "③", "④", "⑤"];

/** 샘플 3차 — 중등·고등 혼합, 서술형 포함. 모든 지문은 자체 창작 (전기문 인물은 가상 인물) */
export const MOCK_C: SeedQuestion[] = [
  {
    id: "s-blank-05",
    type: "blank",
    difficulty: 5,
    grade: "고3",
    passage: {
      body: `We tend to assume that people who make good decisions are those who gather the most information. In reality, more information does not always lead to better choices. Beyond a certain point, extra details can actually make decisions worse, because they distract us from the few factors that really matter. Experienced doctors in emergency rooms, for instance, often focus on a small number of key signs rather than ordering every possible test. Studies of such decisions suggest that this simplified approach can be as accurate as — and sometimes more accurate than — one based on long checklists. Good judgment, then, depends less on collecting everything we can than on <blank>.`,
      translation:
        "우리는 좋은 결정을 내리는 사람이 가장 많은 정보를 모으는 사람이라고 생각하는 경향이 있다. 실제로는 정보가 많다고 항상 더 나은 선택으로 이어지는 것은 아니다. 어느 지점을 넘어서면 추가 정보가 오히려 결정을 더 나쁘게 만들 수 있는데, 정말 중요한 몇 가지 요인에서 우리의 주의를 흩뜨리기 때문이다. 예를 들어 경험 많은 응급실 의사들은 가능한 모든 검사를 하기보다 소수의 핵심 징후에 집중하는 경우가 많다. 이런 결정에 관한 연구들은 이 단순화된 방식이 긴 체크리스트에 근거한 방식만큼, 때로는 그보다 더 정확할 수 있음을 보여 준다. 그렇다면 좋은 판단은 할 수 있는 모든 것을 모으는 것보다 어떤 정보를 무시할지 아는 것에 더 달려 있다.",
    },
    content: {
      choices: [
        "trusting the opinions of the majority",
        "delaying decisions as long as possible",
        "relying on the latest technology",
        "studying past mistakes in detail",
        "knowing which information to ignore",
      ],
    },
    answer: { type: "choice", value: 5 },
    rationale:
      "추가 정보가 중요한 요인에서 주의를 흩뜨리고, 의사들이 소수의 핵심 징후에만 집중해도 정확하다는 내용이므로 좋은 판단은 '어떤 정보를 무시할지 아는 것'에 달려 있다는 ⑤가 적절하다.",
    vocab: [
      { word: "distract", meaning: "(주의를) 흩뜨리다" },
      { word: "simplified", meaning: "단순화된" },
      { word: "judgment", meaning: "판단(력)" },
    ],
  },
  {
    id: "s-blank-06",
    type: "blank",
    difficulty: 2,
    grade: "중3",
    passage: {
      body: `Have you ever noticed that food seems to taste better when you share it with friends? Scientists say this is not just your imagination. When we eat together, we talk, laugh, and relax, and these good feelings become connected to the food. In one study, people who ate chocolate at the same time as another person rated it as more delicious than people who ate it alone. So, the next time you want to enjoy a meal more, you don't need a better recipe. Just <blank>.`,
      translation:
        "친구들과 나눠 먹을 때 음식이 더 맛있게 느껴진다는 것을 알아챈 적이 있는가? 과학자들은 이것이 단지 기분 탓이 아니라고 말한다. 함께 먹을 때 우리는 이야기하고 웃고 긴장을 푸는데, 이런 좋은 감정이 음식과 연결된다. 한 연구에서 다른 사람과 동시에 초콜릿을 먹은 사람들은 혼자 먹은 사람들보다 초콜릿이 더 맛있다고 평가했다. 그러니 다음에 식사를 더 즐기고 싶다면 더 좋은 요리법은 필요 없다. 그냥 누군가를 함께하자고 초대하라.",
    },
    content: {
      choices: ["eat more slowly", "invite someone to join you", "turn off your phone", "buy more expensive food", "try a new restaurant"],
    },
    answer: { type: "choice", value: 2 },
    rationale: "함께 먹을 때 음식이 더 맛있게 느껴진다는 글이므로, 식사를 더 즐기려면 '누군가를 함께하자고 초대하라'는 ②가 알맞다.",
    vocab: [
      { word: "imagination", meaning: "상상, 기분 탓" },
      { word: "rate", meaning: "평가하다" },
      { word: "recipe", meaning: "요리법" },
    ],
  },
  {
    id: "s-atmos-02",
    type: "atmosphere",
    difficulty: 2,
    grade: "중3",
    passage: {
      body: `Snow had been falling all night, and by morning the whole village lay under a thick white blanket. No cars moved on the roads, and the usual sounds of the town had disappeared. Smoke rose slowly from the chimneys into the pale sky. Here and there, a dog barked once and then fell silent again. Children's footprints led from a doorway to a half-finished snowman, its carrot nose slightly crooked. On the hill, the old church stood quietly, its bell covered with snow. Everything seemed to be resting, as the soft flakes kept drifting down.`,
      translation:
        "밤새 눈이 내려 아침이 되자 온 마을이 두꺼운 하얀 담요 아래 놓여 있었다. 도로에는 차 한 대 움직이지 않았고, 평소의 마을 소리는 사라졌다. 굴뚝에서 연기가 창백한 하늘로 천천히 피어올랐다. 여기저기서 개가 한 번 짖고는 다시 조용해졌다. 아이들의 발자국이 한 현관에서 반쯤 만든 눈사람까지 이어져 있었고, 눈사람의 당근 코는 살짝 비뚤어져 있었다. 언덕 위에는 오래된 교회가 종이 눈에 덮인 채 조용히 서 있었다. 부드러운 눈송이가 계속 흩날리는 가운데 모든 것이 쉬고 있는 듯했다.",
    },
    content: {
      choices: ["noisy and festive", "tense and urgent", "sad and gloomy", "calm and peaceful", "mysterious and scary"],
    },
    answer: { type: "choice", value: 4 },
    rationale:
      "차도 다니지 않고 소리가 사라진 마을, 천천히 오르는 연기, 조용히 선 교회와 흩날리는 눈송이 등을 묘사하므로 '고요하고 평화로운' 분위기이다.",
    vocab: [
      { word: "chimney", meaning: "굴뚝" },
      { word: "crooked", meaning: "비뚤어진" },
      { word: "drift", meaning: "(바람에) 떠다니다" },
    ],
  },
  {
    id: "s-purpose-03",
    type: "purpose",
    difficulty: 1,
    grade: "중3",
    passage: {
      body: `Dear Staff of Sunny Swim Center,

I took the 4 p.m. swimming class at your center yesterday. After the class, I changed in the locker room and went home in a hurry because it was raining. When I got home, I realized that I had left my blue backpack in locker number 27. It has my school books and a small black wallet inside. If anyone has found it, could you please keep it at the front desk? I can come to pick it up tomorrow afternoon. Thank you for your help.

Best regards,
Minho Park`,
      translation: `Sunny 수영 센터 직원분들께,
저는 어제 센터에서 오후 4시 수영 강습을 들었습니다. 강습이 끝난 뒤 탈의실에서 옷을 갈아입고 비가 와서 서둘러 집에 갔습니다. 집에 와서야 27번 사물함에 파란 배낭을 두고 왔다는 것을 알았습니다. 안에는 제 교과서와 작은 검은색 지갑이 들어 있습니다. 혹시 찾으신 분이 있으면 안내 데스크에 보관해 주실 수 있을까요? 내일 오후에 찾으러 가겠습니다. 도와주셔서 감사합니다.
박민호 드림`,
    },
    content: {
      choices: [
        "수영 강습 시간 변경을 요청하려고",
        "탈의실 시설 개선을 건의하려고",
        "수영장 회원 등록 방법을 문의하려고",
        "우천 시 휴관 여부를 확인하려고",
        "두고 온 가방을 보관해 달라고 부탁하려고",
      ],
    },
    answer: { type: "choice", value: 5 },
    rationale: "사물함에 배낭을 두고 왔다고 설명한 뒤 '안내 데스크에 보관해 줄 수 있느냐(could you please keep it at the front desk?)'고 부탁하므로 ⑤가 목적이다.",
    vocab: [
      { word: "locker room", meaning: "탈의실" },
      { word: "realize", meaning: "깨닫다" },
      { word: "pick up", meaning: "찾아가다" },
    ],
  },
  {
    id: "s-mood-03",
    type: "mood",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `For the third time that afternoon, the bridge I had built out of wooden sticks collapsed the moment I placed the weight on it. I threw the glue gun onto the desk and stared at the pile of broken pieces. The science fair was in two days, and everyone else in my class seemed to have finished already. I wanted to give up and just write a report instead. Then I noticed that the bridge always broke at the same point — the middle, where the sticks met at a flat angle. I rebuilt that section with triangles, the way I had seen in a photo of an old railway bridge. That evening, I placed the weight on it, then another, then a third. The bridge did not move. I took a picture and sent it to my best friend with three exclamation marks.`,
      translation:
        "그날 오후에만 세 번째로, 나무 막대로 만든 다리가 추를 올리는 순간 무너졌다. 나는 글루건을 책상에 던지고 부서진 조각 더미를 바라보았다. 과학 경진 대회는 이틀 뒤였고, 반 친구들은 다들 이미 끝낸 것 같았다. 포기하고 그냥 보고서나 쓰고 싶었다. 그때 나는 다리가 항상 같은 지점, 즉 막대들이 평평한 각도로 만나는 가운데에서 부서진다는 것을 알아챘다. 나는 오래된 철교 사진에서 본 것처럼 그 부분을 삼각형으로 다시 만들었다. 그날 저녁 추를 하나, 또 하나, 세 번째까지 올렸다. 다리는 꿈쩍도 하지 않았다. 나는 사진을 찍어 가장 친한 친구에게 느낌표 세 개와 함께 보냈다.",
    },
    content: {
      choices: ["frustrated → proud", "excited → bored", "confident → worried", "calm → angry", "ashamed → jealous"],
    },
    answer: { type: "choice", value: 1 },
    rationale:
      "다리가 계속 무너져 글루건을 던지고 포기하고 싶어 했지만(frustrated), 문제를 찾아 고친 다리가 버티자 사진을 찍어 느낌표 세 개와 함께 보냈으므로 뿌듯해했다(proud).",
    vocab: [
      { word: "collapse", meaning: "무너지다" },
      { word: "angle", meaning: "각도" },
      { word: "exclamation mark", meaning: "느낌표" },
    ],
  },
  {
    id: "s-gist-03",
    type: "gist",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `When we hear about an environmental problem, we often feel that the only meaningful solutions must come from governments or large companies. Individual actions, such as carrying a reusable bottle or turning off unused lights, can seem too small to matter. But this view overlooks how behavior spreads. People are strongly influenced by what they see others doing. When one household installs solar panels, its neighbors become more likely to do the same. When a few students start bringing their own containers to the cafeteria, others soon follow. Small personal choices, repeated and observed, can grow into social norms, and social norms are often what push governments and businesses to change.`,
      translation:
        "환경 문제에 대해 들으면 우리는 흔히 의미 있는 해결책은 정부나 대기업에서만 나올 수 있다고 느낀다. 재사용 물병을 들고 다니거나 쓰지 않는 전등을 끄는 것 같은 개인의 행동은 너무 작아서 중요하지 않아 보일 수 있다. 하지만 이런 관점은 행동이 어떻게 퍼지는지를 간과한다. 사람들은 다른 사람들이 하는 것을 보고 강하게 영향을 받는다. 한 가구가 태양광 패널을 설치하면 이웃들도 그렇게 할 가능성이 커진다. 몇몇 학생이 급식실에 자기 용기를 가져오기 시작하면 곧 다른 학생들도 따라 한다. 반복되고 관찰되는 작은 개인적 선택은 사회 규범으로 자랄 수 있으며, 사회 규범은 흔히 정부와 기업이 변하도록 밀어붙이는 힘이 된다.",
    },
    content: {
      choices: [
        "환경 문제는 정부 차원의 해결이 우선되어야 한다.",
        "기업은 친환경 제품 개발에 투자해야 한다.",
        "개인의 환경 보호 활동은 실질적 효과가 미미하다.",
        "이웃 간의 소통이 지역 사회 문제 해결의 열쇠이다.",
        "개인의 작은 실천도 확산되어 사회적 변화를 이끌 수 있다.",
      ],
    },
    answer: { type: "choice", value: 5 },
    rationale:
      "개인의 행동은 작아 보이지만 다른 사람들에게 퍼져 사회 규범이 되고, 그 규범이 정부와 기업을 변화시킨다고 했으므로 ⑤가 요지이다. ①, ③은 글에서 반박하는 통념이다.",
    vocab: [
      { word: "overlook", meaning: "간과하다" },
      { word: "household", meaning: "가구, 가정" },
      { word: "social norm", meaning: "사회 규범" },
    ],
  },
  {
    id: "s-topic-03",
    type: "topic",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Before the invention of refrigerators, people had to find other ways to keep food from spoiling. One of the oldest methods was drying. By removing water from fruits, meat, and fish, people made it difficult for bacteria to grow. Salt was also widely used, since it draws moisture out of food. In colder regions, people stored food in underground cellars or packed it in ice cut from frozen lakes during the winter. Some cultures developed fermentation, which uses helpful bacteria to protect food from harmful ones and creates new flavors at the same time. Many of the foods we enjoy today, such as cheese, kimchi, and dried fruit, began as solutions to this ancient problem.`,
      translation:
        "냉장고가 발명되기 전에 사람들은 음식이 상하지 않게 할 다른 방법을 찾아야 했다. 가장 오래된 방법 중 하나는 말리기였다. 과일, 고기, 생선에서 수분을 없앰으로써 사람들은 세균이 자라기 어렵게 만들었다. 소금도 음식에서 수분을 빼내기 때문에 널리 쓰였다. 추운 지역에서는 음식을 지하 저장고에 보관하거나 겨울 동안 얼어붙은 호수에서 잘라 낸 얼음에 채워 두었다. 어떤 문화권은 발효를 발전시켰는데, 발효는 이로운 세균을 이용해 해로운 세균으로부터 음식을 보호하면서 동시에 새로운 맛을 만든다. 치즈, 김치, 말린 과일처럼 오늘날 우리가 즐기는 많은 음식은 이 오래된 문제에 대한 해결책으로 시작되었다.",
    },
    content: {
      choices: [
        "the health risks of eating preserved food",
        "how refrigerators changed modern kitchens",
        "traditional ways of preserving food",
        "the role of bacteria in the human body",
        "why fermented food is popular around the world",
      ],
    },
    answer: { type: "choice", value: 3 },
    rationale: "냉장고 이전에 쓰인 말리기, 소금 절이기, 지하 저장고와 얼음, 발효 등 음식 보존 방법을 나열하므로 주제는 ③이다.",
    vocab: [
      { word: "spoil", meaning: "상하다" },
      { word: "cellar", meaning: "지하 저장고" },
      { word: "fermentation", meaning: "발효" },
    ],
  },
  {
    id: "s-title-03",
    type: "title",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `In many cities, public benches have been quietly redesigned. Some now have armrests in the middle, slanted seats, or no backs at all. These features are not meant to make benches more comfortable; they are meant to stop people from lying down or sitting for long periods. Designers call this "defensive architecture." Its supporters argue that it keeps public spaces clean and safe. Critics, however, point out that it mainly pushes away those who have nowhere else to go, and that it also makes life harder for elderly people and pregnant women who need a place to rest. The design of a simple bench, it turns out, reflects a society's decisions about who is welcome in public space.`,
      translation:
        "많은 도시에서 공공 벤치가 조용히 다시 디자인되었다. 어떤 벤치는 이제 가운데에 팔걸이가 있거나, 좌석이 기울어져 있거나, 등받이가 아예 없다. 이런 특징은 벤치를 더 편하게 하려는 것이 아니라 사람들이 눕거나 오래 앉아 있지 못하게 하려는 것이다. 디자이너들은 이것을 '방어적 건축'이라 부른다. 지지자들은 그것이 공공장소를 깨끗하고 안전하게 유지한다고 주장한다. 그러나 비판자들은 그것이 주로 달리 갈 곳이 없는 사람들을 밀어내며, 쉴 곳이 필요한 노인과 임신부의 삶도 더 힘들게 만든다고 지적한다. 단순한 벤치의 디자인이 사실은 공공장소에서 누가 환영받는지에 대한 사회의 결정을 반영하는 것이다.",
    },
    content: {
      choices: [
        "How to Build a Comfortable Bench",
        "Who Is the Bench For? The Hidden Message in City Design",
        "Public Parks: The Lungs of the City",
        "Why Elderly People Avoid City Centers",
        "Modern Art in Public Places",
      ],
    },
    answer: { type: "choice", value: 2 },
    rationale:
      "벤치 디자인이 특정 사람들을 밀어내는 '방어적 건축'을 소개하고, 그것이 공공장소에서 누가 환영받는지에 대한 결정을 반영한다고 결론지으므로 ②가 제목으로 적절하다.",
    vocab: [
      { word: "slanted", meaning: "기울어진" },
      { word: "defensive", meaning: "방어적인" },
      { word: "critic", meaning: "비판자" },
    ],
  },
  {
    id: "s-content-03",
    type: "content_match",
    difficulty: 2,
    grade: "고2",
    passage: {
      body: `Amara Osei was born in 1958 in a coastal town in Ghana. Her mother sold fish at the local market, and Amara often helped her before and after school. She was the first person in her family to finish high school, and she later won a scholarship to study marine biology in Canada. During her research, she discovered that overfishing near her hometown was destroying the young fish population. After returning to Ghana in 1989, she worked with local fishing communities to create protected areas where fishing was banned for part of the year. At first, many fishermen opposed the plan, but within ten years their catches had nearly doubled. Osei received an international award for environmental protection in 2004.`,
      translation:
        "Amara Osei는 1958년 가나의 한 해안 마을에서 태어났다. 어머니는 지역 시장에서 생선을 팔았고, Amara는 등교 전후로 어머니를 자주 도왔다. 그녀는 가족 중 처음으로 고등학교를 졸업했고, 이후 장학금을 받아 캐나다에서 해양생물학을 공부했다. 연구를 하던 중 그녀는 고향 근처의 남획이 어린 물고기 개체 수를 파괴하고 있다는 것을 발견했다. 1989년 가나로 돌아온 뒤 그녀는 지역 어촌 공동체와 함께 1년 중 일정 기간 어업을 금지하는 보호 구역을 만들었다. 처음에는 많은 어부들이 그 계획에 반대했지만, 10년 안에 어획량이 거의 두 배가 되었다. Osei는 2004년 국제 환경 보호상을 받았다.",
    },
    content: {
      instruction: "Amara Osei에 관한 다음 글의 내용과 일치하지 않는 것은?",
      choices: [
        "어머니는 지역 시장에서 생선을 팔았다.",
        "가족 중 처음으로 고등학교를 졸업했다.",
        "장학금을 받아 캐나다에서 해양생물학을 공부했다.",
        "처음에는 많은 어부들이 그녀의 계획에 반대했다.",
        "2004년에 국내 환경상을 받았다.",
      ],
    },
    answer: { type: "choice", value: 5 },
    rationale: "'Osei received an international award for environmental protection in 2004.'에서 국제적인 상을 받았다고 했으므로 ⑤가 일치하지 않는다. (글 속 인물은 가상의 인물입니다.)",
    vocab: [
      { word: "coastal", meaning: "해안의" },
      { word: "overfishing", meaning: "남획" },
      { word: "catch", meaning: "어획량" },
    ],
  },
  {
    id: "s-chart-03",
    type: "chart",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `The above graph shows the average daily smartphone use by age group in a certain country in 2019 and 2024. <u1>In 2019, people in their 20s used smartphones the most, while in 2024 teenagers did.</u1> <u2>Smartphone use increased in every age group from 2019 to 2024.</u2> <u3>The increase among teenagers was the largest among the five age groups.</u3> <u4>In 2024, people in their 30s used smartphones more than twice as long as those aged 50 and over.</u4> <u5>People in their 40s spent less than 3.5 hours a day on smartphones in both years.</u5>`,
      translation:
        "위 그래프는 어느 나라의 연령대별 하루 평균 스마트폰 사용 시간을 2019년과 2024년에 대해 보여 준다. ① 2019년에는 20대가 스마트폰을 가장 많이 사용했고 2024년에는 10대가 가장 많이 사용했다. ② 2019년에서 2024년 사이 모든 연령대에서 스마트폰 사용이 늘었다. ③ 10대의 증가 폭이 다섯 연령대 중 가장 컸다. ④ 2024년에 30대는 50대 이상보다 두 배 넘게 오래 스마트폰을 사용했다. ⑤ 40대는 두 해 모두 하루 3.5시간 미만 스마트폰을 사용했다.",
    },
    content: {
      chart: {
        type: "bar",
        title: "Average Daily Smartphone Use by Age Group",
        unit: "hours",
        categories: ["10s", "20s", "30s", "40s", "50s+"],
        series: [
          { name: "2019", values: [4.2, 4.8, 3.6, 3.0, 2.1] },
          { name: "2024", values: [5.1, 5.0, 4.1, 3.2, 2.9] },
        ],
      },
      choices: MARKS,
    },
    answer: { type: "choice", value: 4 },
    rationale:
      "2024년 30대는 4.1시간, 50대 이상은 2.9시간이다. 2.9의 두 배는 5.8시간이므로 '두 배 넘게'라는 ④가 도표와 일치하지 않는다. ③ 증가 폭은 10대 0.9, 20대 0.2, 30대 0.5, 40대 0.2, 50대 이상 0.8로 10대가 가장 크다.",
    vocab: [
      { word: "average", meaning: "평균의" },
      { word: "age group", meaning: "연령대" },
    ],
  },
  {
    id: "s-grammar-03",
    type: "grammar",
    difficulty: 3,
    grade: "고1",
    grammarPointId: "g-passive",
    passage: {
      body: `The Great Wall of China is often described as the only human-made structure <u1>visible</u1> from space. This claim has appeared in textbooks, quiz shows, and travel guides for decades. However, astronauts who have actually been to space say that the wall is very difficult, if not impossible, <u2>to see</u2> with the naked eye. Although the wall is extremely long, it is quite narrow and <u3>made</u3> of materials that are similar in color to the land around it. In fact, highways and airports, which <u4>build</u4> with brighter materials, are easier to spot. The myth shows how easily a false idea can spread when it <u5>is</u5> repeated often enough.`,
      translation:
        "만리장성은 흔히 우주에서 보이는 유일한 인공 구조물로 묘사된다. 이 주장은 수십 년 동안 교과서, 퀴즈 쇼, 여행 안내서에 등장했다. 하지만 실제로 우주에 다녀온 우주 비행사들은 맨눈으로 장성을 보는 것이 불가능하지는 않더라도 매우 어렵다고 말한다. 장성은 매우 길지만 폭이 꽤 좁고 주변 땅과 색이 비슷한 재료로 만들어졌다. 사실 더 밝은 재료로 지어진 고속도로와 공항이 더 찾기 쉽다. 이 잘못된 믿음은 거짓 생각이 충분히 자주 반복될 때 얼마나 쉽게 퍼질 수 있는지 보여 준다.",
    },
    content: { choices: MARKS },
    answer: { type: "choice", value: 4 },
    rationale:
      "④ 선행사 highways and airports는 '지어지는' 대상이므로 수동태 are built가 되어야 한다. ① 앞의 명사를 뒤에서 꾸미는 형용사 visible, ② difficult to see, ③ (is) made of, ⑤ 단수 주어 it에 맞는 수동태 is repeated는 모두 맞다.",
    vocab: [
      { word: "naked eye", meaning: "맨눈, 육안" },
      { word: "spot", meaning: "발견하다" },
      { word: "myth", meaning: "잘못된 통념, 신화" },
    ],
  },
  {
    id: "s-vocab-03",
    type: "vocabulary",
    difficulty: 3,
    grade: "고1",
    passage: {
      body: `Many people believe that talented athletes are simply born with their abilities. While physical gifts certainly help, research suggests that practice plays a far more <u1>minor</u1> role than most people think. Top performers in many sports have spent thousands of hours <u2>refining</u2> their skills, often starting at a young age. What separates them from others is not just the amount of practice but its quality: they focus on their <u3>weaknesses</u3> instead of repeating what they already do well. This kind of practice is often uncomfortable and <u4>demanding</u4>, which is why few people are willing to do it. Talent may open the door, but it is <u5>deliberate</u5> effort that carries athletes through it.`,
      translation:
        "많은 사람들은 재능 있는 운동선수가 그냥 능력을 타고난다고 믿는다. 신체적 재능이 분명 도움이 되지만, 연구에 따르면 연습은 대부분의 사람들이 생각하는 것보다 훨씬 더 중요한 역할을 한다. 많은 종목의 최고 선수들은 흔히 어린 나이부터 시작해 수천 시간 동안 기술을 다듬어 왔다. 그들을 다른 사람과 구별하는 것은 연습의 양만이 아니라 질이다. 그들은 이미 잘하는 것을 반복하는 대신 약점에 집중한다. 이런 연습은 대개 불편하고 힘들어서 기꺼이 하려는 사람이 거의 없다. 재능은 문을 열어 줄 수 있지만, 선수들을 그 문 너머로 데려가는 것은 의도적인 노력이다.",
    },
    content: { choices: MARKS },
    answer: { type: "choice", value: 1 },
    rationale:
      "신체적 재능보다 연습이 중요하다는 흐름이므로, 연습이 생각보다 훨씬 '더 중요한(major)' 역할을 한다고 해야 한다. ① minor(사소한)는 문맥에 맞지 않는다.",
    vocab: [
      { word: "refine", meaning: "다듬다, 개선하다" },
      { word: "demanding", meaning: "힘든, 부담이 큰" },
      { word: "deliberate", meaning: "의도적인, 신중한" },
    ],
  },
  {
    id: "s-irrelevant-03",
    type: "irrelevant",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `Color can influence how we perceive the taste of food. <n1>In one experiment, people were given the same orange-flavored drink colored either orange or green, and many of those who drank the green version said it tasted like lime. <n2>Orange juice is one of the most popular breakfast drinks in many countries because it is rich in vitamin C. <n3>Similarly, strawberry desserts are often judged to be sweeter when they are served on a white plate rather than a black one. <n4>Food companies are well aware of these effects and carefully choose the colors of their products and packaging. <n5>Our eyes, it seems, begin tasting food before our tongues do.`,
      translation:
        "색은 우리가 음식 맛을 인식하는 방식에 영향을 줄 수 있다. ① 한 실험에서 사람들에게 똑같은 오렌지 맛 음료를 주황색이나 초록색으로 물들여 주었는데, 초록색 음료를 마신 사람 중 상당수는 라임 맛이 난다고 말했다. ② 오렌지 주스는 비타민 C가 풍부해서 많은 나라에서 가장 인기 있는 아침 음료 중 하나이다. ③ 마찬가지로 딸기 디저트는 검은 접시보다 흰 접시에 담길 때 더 달다고 평가되는 경우가 많다. ④ 식품 회사들은 이런 효과를 잘 알고 있어서 제품과 포장의 색을 신중하게 고른다. ⑤ 우리 눈은 혀보다 먼저 음식을 맛보기 시작하는 듯하다.",
    },
    content: { choices: MARKS },
    answer: { type: "choice", value: 2 },
    rationale: "색이 맛의 인식에 영향을 준다는 흐름에서, 오렌지 주스가 비타민 C 때문에 인기 있다는 ②는 관계가 없다.",
    vocab: [
      { word: "perceive", meaning: "인식하다" },
      { word: "be aware of", meaning: "~을 알고 있다" },
      { word: "packaging", meaning: "포장" },
    ],
  },
  {
    id: "s-order-04",
    type: "order",
    difficulty: 2,
    grade: "중3",
    passage: {
      body: "",
      translation:
        "꿀은 거의 상하지 않는 몇 안 되는 음식 중 하나지만, 꿀을 만드는 것은 벌에게 고된 일이다. (C) 먼저 일벌들은 이 꽃 저 꽃을 날아다니며 꿀물이라는 달콤한 액체를 모은다. 그것을 특별한 위에 저장해 벌집으로 가져온다. (A) 그곳에서 꿀물을 다른 벌들에게 넘기면, 그 벌들은 그것을 씹으며 당을 분해하는 천연 화학 물질을 더한다. 그런 다음 벌집의 밀랍 방에 펴 바른다. (B) 마지막으로 벌들은 대부분의 수분이 증발해 꿀물이 걸쭉한 꿀이 될 때까지 날개로 방에 바람을 일으킨다. 그러고 나서 신선하게 유지되도록 각 방을 밀랍으로 봉한다.",
    },
    content: {
      given: { text: "Honey is one of the few foods that almost never spoils, but making it is hard work for bees." },
      orderParts: [
        { label: "A", text: "There, they pass the nectar to other bees, who chew it and add natural chemicals that break down its sugars. The bees then spread it into the wax cells of the honeycomb." },
        { label: "B", text: "Finally, they fan the cells with their wings until most of the water evaporates and the nectar becomes thick honey. Then they seal each cell with wax to keep it fresh." },
        { label: "C", text: "First, worker bees fly from flower to flower and collect a sweet liquid called nectar. They store it in a special stomach and carry it back to the hive." },
      ],
      choices: ORDER_CHOICES,
    },
    answer: { type: "choice", value: 4 },
    rationale:
      "First로 꿀물을 모아 벌집으로 가져오는 (C), 그곳(There, 벌집)에서 다른 벌들에게 넘기는 (A), Finally로 수분을 날리고 봉하는 (B)의 순서가 알맞다.",
    vocab: [
      { word: "nectar", meaning: "(꽃의) 꿀물, 화밀" },
      { word: "evaporate", meaning: "증발하다" },
      { word: "seal", meaning: "봉하다" },
    ],
  },
  {
    id: "s-insertion-04",
    type: "insertion",
    difficulty: 3,
    grade: "고1",
    passage: {
      body: `Most people think of sharks as fearsome hunters that attack anything in the water. <pos1> In reality, sharks kill only a handful of people a year worldwide, far fewer than lightning strikes do. <pos2> Humans, on the other hand, kill tens of millions of sharks every year, often just for their fins. <pos3> Because many shark species grow slowly and have few young, their populations cannot recover quickly from such losses. <pos4> This is a serious problem, since sharks play an important role in keeping ocean ecosystems balanced. <pos5> Protecting them is therefore not only about saving one kind of animal but about keeping the whole ocean healthy.`,
      translation:
        "대부분의 사람들은 상어를 물속의 무엇이든 공격하는 무시무시한 사냥꾼으로 생각한다. 실제로 상어 때문에 죽는 사람은 전 세계에서 1년에 몇 명에 불과하며, 번개에 맞아 죽는 사람보다 훨씬 적다. 반면 인간은 흔히 지느러미만을 위해 매년 수천만 마리의 상어를 죽인다. 많은 상어 종은 느리게 자라고 새끼를 적게 낳기 때문에 그런 손실에서 빨리 회복할 수 없다. [그 결과 어떤 종은 지난 50년 동안 70% 넘게 줄어들었다.] 상어는 해양 생태계의 균형을 유지하는 데 중요한 역할을 하기 때문에 이것은 심각한 문제이다. 따라서 상어를 보호하는 것은 한 종류의 동물을 구하는 것일 뿐 아니라 바다 전체를 건강하게 지키는 일이다.",
    },
    content: {
      given: { text: "As a result, some species have declined by more than 70 percent over the past fifty years." },
      choices: MARKS,
    },
    answer: { type: "choice", value: 4 },
    rationale:
      "주어진 문장의 As a result는 '상어가 많이 죽고 개체 수가 빨리 회복되지 못한다'는 원인 뒤에 와야 하고, 그 감소를 This is a serious problem이 받으므로 ④가 적절하다.",
    vocab: [
      { word: "fearsome", meaning: "무시무시한" },
      { word: "fin", meaning: "지느러미" },
      { word: "decline", meaning: "감소하다" },
    ],
  },
  {
    id: "s-summary-03",
    type: "summary",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Many students listen to music while studying, believing that it helps them concentrate. Research shows that the effect depends on the type of music. In one study, students who studied with calm instrumental music in the background remembered about as much as those who studied in silence. However, students who listened to songs with lyrics remembered noticeably less. The researchers explained that lyrics compete with the words we are trying to read, because the brain handles both through the same language system. Music without words, on the other hand, does not create this conflict and may even improve mood.`,
      translation:
        "많은 학생들이 집중에 도움이 된다고 믿으며 공부하면서 음악을 듣는다. 연구에 따르면 그 효과는 음악의 종류에 따라 다르다. 한 연구에서 잔잔한 연주곡을 배경으로 공부한 학생들은 조용한 곳에서 공부한 학생들과 비슷하게 기억했다. 그러나 가사가 있는 노래를 들은 학생들은 눈에 띄게 덜 기억했다. 연구자들은 뇌가 가사와 우리가 읽으려는 단어를 같은 언어 체계로 처리하기 때문에 둘이 경쟁한다고 설명했다. 반면 가사 없는 음악은 이런 충돌을 일으키지 않고 기분을 좋게 할 수도 있다. → 가사가 있는 음악을 들으며 공부하면 기억에 해가 될 수 있는데, 뇌가 두 가지 언어 정보를 한꺼번에 처리해야 하기 때문이다.",
    },
    content: {
      given: { text: "Studying with music that has <blankA> can hurt memory, because the brain must <blankB> two sources of language at once." },
      givenPosition: "bottom",
      choices: ["rhythm … ignore", "lyrics … process", "lyrics … avoid", "silence … compare", "instruments … produce"],
    },
    answer: { type: "choice", value: 2 },
    rationale: "(A) 가사(lyrics)가 있는 노래를 들은 학생들이 덜 기억했고, (B) 뇌가 가사와 읽는 단어를 같은 언어 체계로 처리(process)하기 때문이라고 설명했다.",
    vocab: [
      { word: "instrumental", meaning: "(가사 없는) 연주곡의" },
      { word: "lyrics", meaning: "가사" },
      { word: "conflict", meaning: "충돌" },
    ],
  },
  {
    id: "s-connector-03",
    type: "connector",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `Volcanoes are usually associated with destruction. When they erupt, they can bury towns under ash and lava. <blankA>, volcanic activity also brings long-term benefits. Over time, volcanic ash breaks down into some of the richest soil on Earth, which is why many farming communities live near active volcanoes despite the risks. Volcanic heat can also be used to produce clean energy. <blankB>, Iceland generates a large share of its electricity and heating from geothermal sources linked to volcanic activity.`,
      translation:
        "화산은 보통 파괴와 연관된다. 화산이 분출하면 마을을 화산재와 용암 아래 묻어 버릴 수 있다. (A) 그러나 화산 활동은 장기적인 이점도 가져다준다. 시간이 지나면 화산재는 분해되어 지구에서 가장 비옥한 토양이 되는데, 이 때문에 많은 농업 공동체가 위험에도 불구하고 활화산 근처에 산다. 화산의 열은 깨끗한 에너지를 만드는 데에도 쓰일 수 있다. (B) 예를 들어 아이슬란드는 화산 활동과 연결된 지열에서 전기와 난방의 상당 부분을 얻는다.",
    },
    content: {
      choices: [
        "In addition … In contrast",
        "Therefore … Similarly",
        "In addition … For example",
        "Therefore … In contrast",
        "However … For example",
      ],
    },
    answer: { type: "choice", value: 5 },
    rationale: "(A) 화산의 파괴적인 면과 장기적 이점이 대조되므로 However, (B) 화산 열로 깨끗한 에너지를 만드는 구체적 사례(아이슬란드)가 이어지므로 For example이 알맞다.",
    vocab: [
      { word: "erupt", meaning: "분출하다" },
      { word: "geothermal", meaning: "지열의" },
      { word: "share", meaning: "몫, 비율" },
    ],
  },
  // ── 서술형 (단독 지문) ──
  {
    id: "s-arrange-01",
    type: "arrange",
    category: "naesin",
    difficulty: 2,
    grade: "중2",
    grammarPointId: "g-inf-usage",
    content: {
      instruction: "다음 우리말과 같은 뜻이 되도록 주어진 말을 바르게 배열하시오.",
      given: { label: "우리말", text: "나는 그 소식을 듣고 놀랐다." },
      wordBank: ["to hear", "I", "surprised", "the news", "was"],
    },
    answer: { type: "text", values: [["I was surprised to hear the news."]] },
    rationale: "감정의 원인을 나타내는 to부정사의 부사적 용법: be surprised to + 동사원형(~해서 놀라다).",
  },
  {
    id: "s-cond-01",
    type: "cond_writing",
    category: "naesin",
    difficulty: 3,
    grade: "중3",
    grammarPointId: "g-subj-past",
    content: {
      given: { label: "우리말", text: "내가 너라면, 나는 그에게 사실을 말할 텐데." },
      conditions: ["가정법 과거를 사용할 것", "If I were you로 시작할 것", "tell, truth를 사용할 것", "총 10단어로 쓸 것"],
    },
    answer: {
      type: "essay",
      model: "If I were you, I would tell him the truth.",
      rubric: "가정법 과거 형태(If I were ~, I would + 동사원형) 2점, tell him the truth 어순 2점, 단어 수·철자 1점 (총 5점). would 대신 could도 의미상 감점 1점으로 인정.",
      keywords: ["If I were you", "would tell him the truth"],
    },
    rationale: "현재 사실과 반대되는 상황을 가정할 때는 가정법 과거(If + 주어 + were/과거형, 주어 + would + 동사원형)를 쓴다. 4형식 tell + 간접목적어(him) + 직접목적어(the truth).",
  },
  {
    id: "s-fix-01",
    type: "grammar_fix",
    category: "naesin",
    difficulty: 3,
    grade: "고1",
    grammarPointId: "g-sentence",
    passage: {
      body: `Last summer, my family visited a small island <u1>where</u1> there were no cars. At first, it felt strange <u2>to walk</u2> everywhere, but soon we began to enjoy it. We rode bicycles along the beach and <u3>stopping</u3> at small cafés whenever we felt tired. The island was so quiet that we could hear the waves <u4>crashing</u4> all night. It was the most relaxing vacation I <u5>have ever had</u5>.`,
      translation:
        "지난여름 우리 가족은 차가 없는 작은 섬을 방문했다. 처음에는 어디든 걸어 다니는 것이 이상하게 느껴졌지만 곧 그것을 즐기기 시작했다. 우리는 해변을 따라 자전거를 탔고 피곤할 때마다 작은 카페에 들렀다. 섬이 너무 조용해서 밤새 파도가 부서지는 소리를 들을 수 있었다. 그것은 내가 보낸 휴가 중 가장 편안한 휴가였다.",
    },
    content: { blankLabels: ["틀린 곳 번호", "바르게 고친 형태"] },
    answer: { type: "text", values: [["3", "③"], ["stopped"]] },
    rationale: "③ and로 연결된 두 동사는 시제와 형태가 같아야 한다(병렬 구조). rode와 나란히 과거형 stopped가 되어야 한다.",
  },
  {
    id: "s-sumwrite-01",
    type: "summary_write",
    category: "naesin",
    difficulty: 3,
    grade: "고1",
    passage: {
      body: `Some people believe that being kind to others means always saying yes. They agree to every request, even when they are already exhausted, because they are afraid of disappointing anyone. Over time, however, this habit can lead to stress and resentment. Psychologists suggest that setting clear limits is actually a healthier form of kindness. When you honestly say no to things you cannot do, you have more energy for the things you truly care about, and the help you give becomes more genuine. Healthy relationships are built not on endless agreement but on honesty.`,
      translation:
        "어떤 사람들은 남에게 친절하다는 것이 항상 '예'라고 말하는 것이라고 믿는다. 그들은 누군가를 실망시킬까 두려워 이미 지쳐 있을 때조차 모든 부탁을 들어준다. 그러나 시간이 지나면 이 습관은 스트레스와 분노로 이어질 수 있다. 심리학자들은 분명한 한계를 정하는 것이 사실 더 건강한 형태의 친절이라고 말한다. 할 수 없는 일에 솔직하게 '아니요'라고 말하면 정말 아끼는 일에 쓸 에너지가 더 많아지고, 당신이 베푸는 도움은 더 진심이 된다. 건강한 관계는 끝없는 동의가 아니라 정직 위에 세워진다.",
    },
    content: {
      given: { text: "Saying <blankA> to some requests can be a healthier form of kindness, because it allows you to help others in a more <blankB> way." },
      givenPosition: "bottom",
      blankLabels: ["(A)", "(B)"],
    },
    answer: { type: "text", values: [["no"], ["genuine"]] },
    rationale: "(A) honestly say no to things you cannot do → no (B) the help you give becomes more genuine → genuine",
  },
];
