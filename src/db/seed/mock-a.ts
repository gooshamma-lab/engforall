import type { SeedQuestion } from "./types";

/** 모의고사형 샘플 1차 — 모든 지문은 자체 창작 */
export const MOCK_A: SeedQuestion[] = [
  {
    id: "s-purpose-01",
    type: "purpose",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Dear Residents of Maple Street,

My name is Laura Kim, and I coordinate the Saturday Reading Club at Riverside Public Library. For the past three years, our volunteers have read stories aloud to children aged five to eight, and the program has grown far beyond what we expected. Last month alone, more than sixty children joined us. Unfortunately, two of our long-time volunteers are moving away this spring, and we cannot continue every session without help. We are looking for neighbors who can spare one Saturday morning a month to read with small groups of children. No teaching experience is necessary; we will provide a short training session and all the books you need. If you are interested, please call the library front desk by March 20.

Warm regards,
Laura Kim`,
      translation: `Maple 가 주민 여러분께,
저는 Laura Kim이고 Riverside 공공 도서관의 토요 독서 모임을 담당하고 있습니다. 지난 3년 동안 자원봉사자들이 5~8세 아이들에게 이야기를 소리 내어 읽어 주었고, 프로그램은 저희의 예상을 훨씬 넘어 성장했습니다. 지난달에만 60명이 넘는 아이들이 참여했습니다. 안타깝게도 오랫동안 함께해 온 자원봉사자 두 분이 이번 봄에 이사를 가게 되어, 도움 없이는 모든 회차를 계속할 수 없습니다. 한 달에 한 번 토요일 오전 시간을 내어 아이들 소그룹과 함께 책을 읽어 주실 이웃을 찾고 있습니다. 가르친 경험은 필요 없으며, 짧은 교육과 필요한 모든 책을 제공해 드립니다. 관심 있으신 분은 3월 20일까지 도서관 안내 데스크로 전화해 주세요.
Laura Kim 드림`,
    },
    content: {
      choices: [
        "도서관 독서 모임의 일정 변경을 안내하려고",
        "아이들을 위한 도서 기부를 요청하려고",
        "독서 모임에서 아이들에게 책을 읽어 줄 자원봉사자를 모집하려고",
        "자원봉사자 교육 프로그램의 신설을 홍보하려고",
        "도서관 이용 시간의 연장을 건의하려고",
      ],
    },
    answer: { type: "choice", value: 3 },
    rationale:
      "기존 자원봉사자 두 명이 떠나게 되어 한 달에 한 번 토요일 오전에 아이들과 책을 읽어 줄 이웃을 찾는다(We are looking for neighbors who can spare one Saturday morning a month to read with small groups of children)고 했으므로 글의 목적은 ③이다. 교육(④)은 지원자에게 제공한다는 부가 정보일 뿐이다.",
    vocab: [
      { word: "coordinate", meaning: "담당하다, 조정하다" },
      { word: "spare", meaning: "(시간을) 내다" },
      { word: "session", meaning: "(활동) 시간, 회차" },
    ],
  },
  {
    id: "s-mood-01",
    type: "mood",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `When my name was called, I walked onto the stage and sat down at the piano. The hall was completely silent, and I could hear my own heartbeat. My fingers felt cold and stiff, and for a terrible moment I could not remember the first note of the piece I had practiced for months. I glanced at my teacher in the front row. She nodded slowly, as if to say, "You know this." I took a deep breath and began. Little by little, the music came back to me, one phrase after another. When the last chord faded, there was a short pause, and then the audience burst into applause. My shoulders, which had been tight for an hour, finally dropped. I bowed, smiling, and thought, "I actually did it."`,
      translation:
        "내 이름이 불리자 나는 무대로 걸어 나가 피아노 앞에 앉았다. 홀은 완전히 조용했고 내 심장 소리가 들릴 정도였다. 손가락은 차갑고 뻣뻣했으며, 끔찍하게도 몇 달 동안 연습한 곡의 첫 음이 잠시 기억나지 않았다. 나는 맨 앞줄의 선생님을 힐끗 보았다. 선생님은 '너는 이걸 알고 있어'라고 말하듯 천천히 고개를 끄덕였다. 나는 숨을 깊이 들이쉬고 연주를 시작했다. 조금씩 음악이 한 소절씩 다시 떠올랐다. 마지막 화음이 사라지자 잠깐의 정적이 흐른 뒤 관객들이 박수를 터뜨렸다. 한 시간 동안 굳어 있던 내 어깨가 마침내 내려갔다. 나는 웃으며 인사했고 '내가 정말 해냈어'라고 생각했다.",
    },
    content: {
      choices: ["nervous → relieved", "bored → excited", "calm → annoyed", "hopeful → disappointed", "proud → ashamed"],
    },
    answer: { type: "choice", value: 1 },
    rationale:
      "처음에는 심장 소리가 들리고 손가락이 굳고 첫 음이 기억나지 않을 만큼 긴장했지만(nervous), 연주를 마치고 박수를 받으며 어깨가 풀리고 '해냈다'고 생각하므로 안도했다(relieved).",
    vocab: [
      { word: "stiff", meaning: "뻣뻣한" },
      { word: "glance", meaning: "힐끗 보다" },
      { word: "burst into", meaning: "갑자기 ~하기 시작하다" },
    ],
  },
  {
    id: "s-claim-01",
    type: "claim",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Many students believe that the best way to prepare for an exam is to cut back on sleep and study late into the night. It seems logical: more hours at the desk should mean more learning. But this belief ignores what happens in the brain while we sleep. During deep sleep, the brain replays and organizes the information we took in during the day, turning fragile short-term memories into lasting knowledge. When we skip sleep, we interrupt this process, and much of what we studied simply fades away. Tired students also read more slowly, make more careless mistakes, and find it harder to focus. If you want your study time to pay off, protect your sleep as seriously as you protect your study schedule. A well-rested mind will remember more in fewer hours.`,
      translation:
        "많은 학생들은 시험을 준비하는 가장 좋은 방법이 잠을 줄이고 밤늦게까지 공부하는 것이라고 믿는다. 책상 앞에 더 오래 앉아 있으면 더 많이 배울 것이라는 생각은 논리적으로 보인다. 하지만 이 믿음은 우리가 자는 동안 뇌에서 일어나는 일을 무시한다. 깊은 잠을 자는 동안 뇌는 낮에 받아들인 정보를 다시 재생하고 정리하여 깨지기 쉬운 단기 기억을 오래가는 지식으로 바꾼다. 잠을 건너뛰면 이 과정이 방해를 받고, 공부한 것의 상당 부분이 그냥 사라진다. 피곤한 학생은 또한 더 느리게 읽고, 부주의한 실수를 더 많이 하며, 집중하기 더 어려워한다. 공부 시간이 성과를 내기를 원한다면 공부 계획을 지키는 것만큼 진지하게 수면을 지켜라. 잘 쉰 정신은 더 적은 시간에 더 많이 기억할 것이다.",
    },
    content: {
      choices: [
        "시험 기간에는 학습 시간을 최대한 늘려야 한다.",
        "학습 효과를 높이려면 충분한 수면을 확보해야 한다.",
        "수면 습관은 어릴 때부터 부모가 관리해야 한다.",
        "낮잠은 학업 성취도를 떨어뜨리므로 피해야 한다.",
        "공부 계획은 개인의 생활 리듬에 맞춰 세워야 한다.",
      ],
    },
    answer: { type: "choice", value: 2 },
    rationale:
      "필자는 수면 중에 기억이 정리된다는 근거를 들며 '공부 시간이 성과를 내기를 원한다면 수면을 진지하게 지켜라(protect your sleep as seriously as you protect your study schedule)'라고 주장한다.",
    vocab: [
      { word: "cut back on", meaning: "~을 줄이다" },
      { word: "fragile", meaning: "깨지기 쉬운, 취약한" },
      { word: "pay off", meaning: "성과를 내다" },
    ],
  },
  {
    id: "s-implication-01",
    type: "implication",
    difficulty: 4,
    grade: "고2",
    passage: {
      body: `Many beginning writers freeze in front of a blank page because they expect every sentence to be perfect. They write a line, delete it, and write it again, hoping that the right words will appear on the first try. Experienced writers approach the task very differently. They know that the first draft is <u>a conversation with yourself</u>. In it, they ask questions, follow strange ideas, and try out arguments that may not survive. Nobody else is meant to see this version, so there is no reason to be afraid of mistakes. Only after they have discovered what they really want to say do they begin to think about their readers — cutting, reorganizing, and polishing until the text becomes clear. Treating the first draft this way frees writers from the pressure of perfection and lets their thinking move.`,
      translation:
        "초보 작가들은 모든 문장이 완벽하기를 기대하기 때문에 빈 페이지 앞에서 얼어붙는다. 그들은 한 줄을 쓰고 지우고 다시 쓰며 첫 시도에 딱 맞는 단어가 나타나기를 바란다. 경험 많은 작가들은 이 일에 매우 다르게 접근한다. 그들은 초고가 '자기 자신과의 대화'라는 것을 안다. 초고에서 그들은 질문을 던지고, 낯선 생각을 따라가 보고, 살아남지 못할 수도 있는 주장을 시험해 본다. 이 버전은 다른 누구에게도 보여 주기 위한 것이 아니므로 실수를 두려워할 이유가 없다. 자신이 정말로 말하고 싶은 것을 발견한 후에야 그들은 독자를 생각하기 시작하여, 글이 명료해질 때까지 자르고 재구성하고 다듬는다. 초고를 이렇게 다루는 것은 작가를 완벽함의 압박에서 해방시키고 생각이 움직이게 한다.",
    },
    content: {
      choices: [
        "a stage for discovering what you think before writing for others",
        "a final version that shows your best writing skills",
        "a private diary that should never be revised",
        "a discussion with readers about their expectations",
        "a habit of copying sentences from other writers",
      ],
    },
    answer: { type: "choice", value: 1 },
    rationale:
      "초고에서는 질문을 던지고 생각을 시험하며, '정말 말하고 싶은 것을 발견한 후에야' 독자를 생각한다고 했다. 따라서 '자기 자신과의 대화'는 남을 위해 쓰기 전에 자신의 생각을 찾아가는 단계라는 뜻이다.",
    vocab: [
      { word: "freeze", meaning: "얼어붙다, 굳다" },
      { word: "draft", meaning: "초고, 원고" },
      { word: "polish", meaning: "다듬다" },
    ],
  },
  {
    id: "s-gist-01",
    type: "gist",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Imagine two people learning to play the guitar. The first practices for five hours every Sunday, while the second plays for just twenty minutes every day. By the end of the month, the first person has spent more time with the instrument, yet the second usually plays better. The reason lies in how skills are built. Each short session strengthens the connections in the brain that control the movement, and the following day's practice builds on that foundation before it weakens. Long, irregular sessions, on the other hand, leave large gaps in which much of the progress is lost, and the learner must spend part of each session simply recovering what was forgotten. Steady, daily effort may feel less impressive, but it is the path that actually leads to mastery.`,
      translation:
        "기타를 배우는 두 사람을 상상해 보라. 첫 번째 사람은 매주 일요일 다섯 시간씩 연습하고, 두 번째 사람은 매일 20분씩만 연주한다. 한 달이 끝날 무렵 첫 번째 사람이 악기와 더 많은 시간을 보냈지만, 보통 두 번째 사람이 더 잘 연주한다. 그 이유는 기술이 만들어지는 방식에 있다. 짧은 연습 하나하나가 동작을 조절하는 뇌의 연결을 강화하고, 다음 날의 연습은 그 기반이 약해지기 전에 그 위에 쌓인다. 반면 길고 불규칙한 연습은 큰 공백을 남겨 그 사이에 많은 발전이 사라지고, 학습자는 매번 연습 시간의 일부를 잊어버린 것을 되찾는 데 써야 한다. 꾸준한 매일의 노력은 덜 인상적으로 느껴질 수 있지만, 실제로 숙달로 이어지는 길이다.",
    },
    content: {
      choices: [
        "꾸준한 짧은 연습이 가끔 몰아서 하는 연습보다 효과적이다.",
        "목표는 크게 세울수록 달성 가능성이 높다.",
        "새로운 기술은 전문가에게 배워야 빨리 익힐 수 있다.",
        "휴식 없는 연습은 오히려 실력을 떨어뜨린다.",
        "연습의 양보다 타고난 재능이 더 중요하다.",
      ],
    },
    answer: { type: "choice", value: 1 },
    rationale:
      "매일 20분 연습한 사람이 일요일에 몰아서 다섯 시간 연습한 사람보다 잘하게 되는 이유를 설명하고, 마지막 문장에서 '꾸준한 매일의 노력이 숙달로 이어지는 길'이라고 정리한다.",
    vocab: [
      { word: "irregular", meaning: "불규칙한" },
      { word: "foundation", meaning: "기반, 토대" },
      { word: "mastery", meaning: "숙달" },
    ],
  },
  {
    id: "s-topic-01",
    type: "topic",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `We usually treat boredom as a problem to be solved as quickly as possible. The moment we have nothing to do, we reach for our phones and fill the empty minutes with videos and messages. Yet researchers have found that boredom may serve a valuable purpose. In one study, participants who first completed a dull task, such as copying numbers from a phone book, later came up with more creative uses for everyday objects than those who had not been bored. When the mind is not occupied by outside stimulation, it begins to wander, and in that wandering it connects ideas that normally stay apart. In this sense, boredom is less an empty space than a quiet workshop. By constantly escaping it, we may be giving up one of the most natural sources of new ideas.`,
      translation:
        "우리는 보통 지루함을 가능한 한 빨리 해결해야 할 문제로 여긴다. 할 일이 없어지는 순간 휴대 전화를 집어 들고 빈 시간을 동영상과 메시지로 채운다. 그러나 연구자들은 지루함이 가치 있는 목적을 가질 수 있다는 것을 발견했다. 한 연구에서 전화번호부의 번호를 베껴 쓰는 것 같은 따분한 과제를 먼저 한 참가자들은 지루함을 겪지 않은 사람들보다 일상 물건의 더 창의적인 용도를 생각해 냈다. 정신이 외부 자극에 사로잡혀 있지 않으면 떠돌기 시작하고, 그렇게 떠도는 동안 평소에는 떨어져 있는 생각들을 연결한다. 이런 의미에서 지루함은 빈 공간이라기보다 조용한 작업실이다. 끊임없이 지루함에서 도망침으로써 우리는 새로운 아이디어의 가장 자연스러운 원천 중 하나를 포기하고 있는지도 모른다.",
    },
    content: {
      choices: [
        "the importance of keeping children busy",
        "ways to reduce boredom at work",
        "the positive role of boredom in creative thinking",
        "the negative effects of smartphones on sleep",
        "the difference between boredom and loneliness",
      ],
    },
    answer: { type: "choice", value: 3 },
    rationale:
      "지루한 과제를 한 사람들이 더 창의적인 아이디어를 냈다는 연구와 '지루함은 조용한 작업실'이라는 비유를 통해 지루함이 창의적 사고에 긍정적 역할을 한다는 내용을 전달한다.",
    vocab: [
      { word: "dull", meaning: "따분한" },
      { word: "stimulation", meaning: "자극" },
      { word: "wander", meaning: "(생각이) 떠돌다" },
    ],
  },
  {
    id: "s-title-01",
    type: "title",
    difficulty: 3,
    grade: "고1",
    passage: {
      body: `For a long time, scientists viewed a forest as a collection of individual trees, each competing with its neighbors for sunlight, water, and nutrients. Recent research, however, paints a very different picture. Beneath the forest floor lies a vast web of fungi that connects the roots of different trees. Through this network, trees can exchange sugars, water, and even chemical warning signals. When one tree is attacked by insects, it can release substances that travel through the fungi, prompting nearby trees to prepare their own defenses. Older, larger trees have also been found to send nutrients to young trees growing in the shade. Far from being lonely competitors, the trees of a forest appear to live in a cooperative community, linked by a hidden system of communication.`,
      translation:
        "오랫동안 과학자들은 숲을 각자 햇빛, 물, 영양분을 두고 이웃과 경쟁하는 개별 나무들의 집합으로 보았다. 그러나 최근 연구는 매우 다른 그림을 보여 준다. 숲 바닥 아래에는 서로 다른 나무의 뿌리를 연결하는 거대한 균류의 망이 있다. 이 네트워크를 통해 나무들은 당분, 물, 심지어 화학적 경고 신호까지 주고받을 수 있다. 한 나무가 곤충의 공격을 받으면 균류를 통해 이동하는 물질을 내보내 주변 나무들이 스스로 방어를 준비하게 할 수 있다. 나이 많고 큰 나무가 그늘에서 자라는 어린 나무에게 영양분을 보낸다는 것도 밝혀졌다. 숲의 나무들은 외로운 경쟁자이기는커녕 숨겨진 소통 체계로 연결된 협력 공동체 속에서 살아가는 것으로 보인다.",
    },
    content: {
      choices: [
        "Trees Talk: The Hidden Network Beneath the Forest",
        "How to Plant a Tree in Your Garden",
        "Why Wild Mushrooms Are Dangerous to Eat",
        "The Fierce Competition Among Forest Plants",
        "Cutting Down Trees: A Necessary Evil?",
      ],
    },
    answer: { type: "choice", value: 1 },
    rationale:
      "나무들이 땅속 균류 네트워크를 통해 영양분과 경고 신호를 주고받으며 협력한다는 내용이므로 ①이 적절하다. ④는 과거의 관점으로, 글에서 반박하는 내용이다.",
    vocab: [
      { word: "fungi", meaning: "균류 (fungus의 복수)" },
      { word: "prompt", meaning: "~하도록 촉구하다" },
      { word: "far from", meaning: "결코 ~이 아닌" },
    ],
  },
  {
    id: "s-chart-01",
    type: "chart",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `The above graph shows the percentages of teens in Riverton City who did each after-school activity in 2015 and 2025. <u1>In both years, watching online videos was the most popular activity among the five.</u1> <u2>The percentage of teens who played sports decreased by 8 percentage points from 2015 to 2025.</u2> <u3>In 2015, the percentage of teens who read books was more than twice that of teens who had a part-time job.</u3> <u4>Gaming was the second most popular activity in 2025, while it ranked third in 2015.</u4> <u5>The percentage of teens who had a part-time job was the lowest in both years, and it increased from 2015 to 2025.</u5>`,
      translation:
        "위 그래프는 Riverton 시의 십 대 중 2015년과 2025년에 각 방과 후 활동을 한 비율을 보여 준다. ① 두 해 모두 온라인 동영상 시청이 다섯 가지 활동 중 가장 인기 있었다. ② 운동을 한 십 대의 비율은 2015년에서 2025년 사이 8%p 감소했다. ③ 2015년에 책을 읽은 십 대의 비율은 아르바이트를 한 십 대 비율의 두 배가 넘었다. ④ 게임은 2025년에 두 번째로 인기 있는 활동이었고, 2015년에는 세 번째였다. ⑤ 아르바이트를 한 십 대의 비율은 두 해 모두 가장 낮았고, 2015년에서 2025년 사이 증가했다.",
    },
    content: {
      chart: {
        type: "bar",
        title: "After-School Activities of Teens in Riverton City",
        unit: "%",
        categories: ["Online Videos", "Sports", "Reading", "Gaming", "Part-time Job"],
        series: [
          { name: "2015", values: [45, 38, 27, 33, 12] },
          { name: "2025", values: [68, 30, 18, 41, 10] },
        ],
      },
      choices: ["①", "②", "③", "④", "⑤"],
    },
    answer: { type: "choice", value: 5 },
    rationale:
      "아르바이트 비율은 두 해 모두 가장 낮은 것은 맞지만 12%에서 10%로 감소했으므로 '증가했다'는 ⑤가 도표와 일치하지 않는다. ③은 27%가 12%의 두 배(24%)보다 크므로 맞다.",
    vocab: [
      { word: "percentage point", meaning: "퍼센트포인트(%p)" },
      { word: "rank", meaning: "(순위를) 차지하다" },
    ],
  },
  {
    id: "s-content-01",
    type: "content_match",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Clara Hensley was born in 1891 in a small farming town in Ohio. As a child, she spent hours collecting wild flowers and pressing them between the pages of old books. Although few women at the time attended university, she studied biology at a college in Chicago and graduated at the top of her class. After graduation, she traveled to South America, where she spent six years recording plants that had never been described by scientists. Her drawings were so detailed that they are still used in textbooks today. In 1930, she returned to the United States and became the first female director of the city's botanical garden. She never married, but she trained dozens of young researchers, many of whom went on to become respected scientists themselves.`,
      translation:
        "Clara Hensley는 1891년 오하이오의 작은 농촌 마을에서 태어났다. 어린 시절 그녀는 몇 시간씩 야생화를 모아 오래된 책장 사이에 눌러 두곤 했다. 당시 대학에 다니는 여성은 거의 없었지만, 그녀는 시카고의 한 대학에서 생물학을 공부했고 수석으로 졸업했다. 졸업 후 남아메리카로 가서 과학자들이 한 번도 기술한 적 없는 식물들을 6년 동안 기록했다. 그녀의 그림은 매우 정밀해서 오늘날에도 교과서에 사용된다. 1930년 미국으로 돌아와 시 식물원의 첫 여성 원장이 되었다. 그녀는 결혼하지 않았지만 수십 명의 젊은 연구자를 길러 냈고, 그중 다수가 존경받는 과학자가 되었다.",
    },
    content: {
      instruction: "Clara Hensley에 관한 다음 글의 내용과 일치하지 않는 것은?",
      choices: [
        "어린 시절 야생화를 모아 책 사이에 눌러 보관했다.",
        "시카고의 대학에서 생물학을 공부했다.",
        "남아메리카에서 6년 동안 식물을 기록했다.",
        "그녀의 그림은 오늘날 교과서에서 사용되지 않는다.",
        "1930년에 식물원의 첫 여성 원장이 되었다.",
      ],
    },
    answer: { type: "choice", value: 4 },
    rationale: "'Her drawings were so detailed that they are still used in textbooks today.'에서 그림이 오늘날에도 교과서에 쓰인다고 했으므로 ④가 일치하지 않는다. (글 속 인물은 가상의 인물입니다.)",
    vocab: [
      { word: "botanical garden", meaning: "식물원" },
      { word: "describe", meaning: "(학문적으로) 기술하다" },
    ],
  },
  {
    id: "s-notice-01",
    type: "notice",
    difficulty: 1,
    grade: "고1",
    passage: {
      body: `<b>Greenview Teen Photo Contest</b>
Show us the beauty of our town through your camera!

<b>Theme:</b> Everyday Moments in Greenview
<b>Who Can Enter:</b> Students aged 13 to 18 who live in Greenview

<b>How to Enter</b>
• Submit up to two photos through the city's website.
• Photos must be taken between May 1 and June 30.
• Edited photos are not accepted, except for brightness adjustments.
<b>Deadline:</b> July 10, 6 p.m.

<b>Prizes</b>
• 1st Place: $200 and a digital camera
• 2nd Place: $100
• All winning photos will be displayed at the City Hall gallery in August.

Winners will be announced on the city's website on July 25.`,
      translation:
        "Greenview 청소년 사진 공모전 — 카메라로 우리 마을의 아름다움을 보여 주세요! 주제: Greenview의 일상의 순간들 / 참가 대상: Greenview에 사는 13~18세 학생 / 참가 방법: 시 웹사이트로 사진 최대 2장 제출, 5월 1일~6월 30일 사이에 찍은 사진, 밝기 조정을 제외한 편집 사진은 받지 않음 / 마감: 7월 10일 오후 6시 / 상품: 1등 200달러와 디지털카메라, 2등 100달러, 모든 수상작은 8월에 시청 갤러리에 전시 / 수상자는 7월 25일 시 웹사이트에 발표.",
    },
    content: {
      instruction: "Greenview Teen Photo Contest에 관한 다음 안내문의 내용과 일치하는 것은?",
      choices: [
        "13세부터 18세까지 누구나 참가할 수 있다.",
        "사진은 한 사람당 세 장까지 제출할 수 있다.",
        "밝기 조정을 제외한 편집 사진은 받지 않는다.",
        "1등에게는 상금만 수여된다.",
        "수상작은 7월에 시청 갤러리에 전시된다.",
      ],
    },
    answer: { type: "choice", value: 3 },
    rationale:
      "'Edited photos are not accepted, except for brightness adjustments.'와 일치한다. ① Greenview 거주 학생만, ② 최대 2장, ④ 디지털카메라도 수여, ⑤ 8월에 전시.",
    vocab: [
      { word: "submit", meaning: "제출하다" },
      { word: "adjustment", meaning: "조정" },
    ],
  },
  {
    id: "s-reference-01",
    type: "reference",
    difficulty: 2,
    grade: "중3",
    passage: {
      body: `Every morning, Ethan walked his old dog, Max, to the park near their house. One day, Max stopped suddenly and refused to move. Ethan pulled the leash, but <u1>he</u1> would not take a single step. Worried, Ethan knelt down and checked <u2>his</u2> paws. There was a small piece of glass stuck in one of them. Ethan carefully removed it, and Max licked <u3>his</u3> hand as if to say thank you. After that, Ethan carried <u4>him</u4> all the way home, even though the dog was heavy. That night, Max slept next to Ethan's bed, wagging <u5>his</u5> tail in his dreams.`,
      translation:
        "매일 아침 Ethan은 늙은 개 Max를 집 근처 공원으로 산책시켰다. 어느 날 Max가 갑자기 멈추더니 움직이려 하지 않았다. Ethan이 목줄을 당겼지만 ①그(Max)는 한 걸음도 떼지 않았다. 걱정이 된 Ethan은 무릎을 꿇고 ②그(Max)의 발을 살폈다. 발 하나에 작은 유리 조각이 박혀 있었다. Ethan이 조심스럽게 그것을 빼내자 Max는 고맙다고 말하듯 ③그(Ethan)의 손을 핥았다. 그 후 Ethan은 개가 무거웠지만 집까지 내내 ④그(Max)를 안고 갔다. 그날 밤 Max는 Ethan의 침대 옆에서 꿈속에서 ⑤자기(Max) 꼬리를 흔들며 잤다.",
    },
    content: { choices: ["①", "②", "③", "④", "⑤"] },
    answer: { type: "choice", value: 3 },
    rationale: "③의 his는 Max가 핥은 손의 주인, 즉 Ethan을 가리킨다. 나머지는 모두 개 Max를 가리킨다.",
    vocab: [
      { word: "leash", meaning: "(개의) 목줄" },
      { word: "kneel", meaning: "무릎을 꿇다 (과거형 knelt)" },
    ],
  },
  {
    id: "s-grammar-01",
    type: "grammar",
    difficulty: 3,
    grade: "고1",
    grammarPointId: "g-agreement",
    passage: {
      body: `Have you ever wondered why some memories stay with us for decades while others disappear within hours? Scientists believe that emotion plays a key role. When we experience something <u1>exciting</u1> or frightening, the brain releases chemicals that strengthen the memory of that moment. This is why most people can remember exactly where they were when they heard important news, but cannot recall <u2>what</u2> they ate for lunch last Tuesday. Repetition also matters. Information that is reviewed several times <u3>is</u3> more likely to be stored for the long term. Interestingly, sleep helps as well, because the brain uses that time <u4>to organize</u4> the day's experiences. In short, the memories that <u5>lasts</u5> the longest are usually emotional, repeated, and followed by a good night's sleep.`,
      translation:
        "어떤 기억은 수십 년 동안 남아 있는데 다른 기억은 몇 시간 안에 사라지는 이유가 궁금했던 적이 있는가? 과학자들은 감정이 핵심 역할을 한다고 믿는다. 신나거나 무서운 일을 경험하면 뇌는 그 순간의 기억을 강화하는 화학 물질을 분비한다. 이것이 대부분의 사람들이 중요한 소식을 들었을 때 정확히 어디에 있었는지는 기억하지만 지난 화요일 점심에 무엇을 먹었는지는 기억하지 못하는 이유다. 반복도 중요하다. 여러 번 복습한 정보는 장기적으로 저장될 가능성이 더 높다. 흥미롭게도 잠도 도움이 되는데, 뇌가 그 시간을 하루의 경험을 정리하는 데 쓰기 때문이다. 요컨대 가장 오래 지속되는 기억은 대개 감정적이고, 반복되었으며, 숙면이 뒤따른 기억이다.",
    },
    content: { choices: ["①", "②", "③", "④", "⑤"] },
    answer: { type: "choice", value: 5 },
    rationale:
      "⑤ 관계대명사 that의 선행사는 복수 명사 the memories이므로 동사도 복수형 last가 되어야 한다. ① something을 수식하는 형용사 exciting(사물이 흥미를 유발) ② recall의 목적어가 되는 의문사절 ③ 주어 Information은 단수 ④ use A to부정사: ~하는 데 A를 쓰다.",
    vocab: [
      { word: "release", meaning: "분비하다, 방출하다" },
      { word: "recall", meaning: "기억해 내다" },
    ],
  },
  {
    id: "s-vocab-01",
    type: "vocabulary",
    difficulty: 3,
    grade: "고1",
    passage: {
      body: `Plastic was once celebrated as a miracle material. It was cheap, light, and <u1>durable</u1>, which made it perfect for everything from food packaging to medical equipment. However, the very quality that made plastic so useful has turned into a serious problem. Because it does not easily break down, most of the plastic ever produced still <u2>exists</u2> somewhere on the planet, much of it in the oceans. Sea animals often <u3>mistake</u3> small pieces of plastic for food, which can harm or even kill them. In response, many cities have begun to <u4>encourage</u4> single-use plastic bags and straws. Scientists are also developing new materials that can <u5>decompose</u5> naturally within a few months.`,
      translation:
        "플라스틱은 한때 기적의 소재로 칭송받았다. 값싸고 가볍고 ①내구성이 있어서 식품 포장부터 의료 장비까지 모든 것에 완벽했다. 그러나 플라스틱을 그토록 유용하게 만든 바로 그 특성이 심각한 문제로 바뀌었다. 쉽게 분해되지 않기 때문에 지금까지 생산된 플라스틱 대부분이 여전히 지구 어딘가에 ②존재하고, 그중 상당수는 바다에 있다. 바다 동물들은 종종 작은 플라스틱 조각을 먹이로 ③착각하는데, 이는 그들을 해치거나 심지어 죽일 수 있다. 이에 대응하여 많은 도시가 일회용 비닐봉지와 빨대를 ④(→금지하기) 시작했다. 과학자들은 또한 몇 달 안에 자연적으로 ⑤분해될 수 있는 새로운 소재를 개발하고 있다.",
    },
    content: { choices: ["①", "②", "③", "④", "⑤"] },
    answer: { type: "choice", value: 4 },
    rationale:
      "플라스틱이 바다 동물에게 해를 끼치는 문제에 대한 '대응(In response)'이므로 일회용 비닐봉지와 빨대를 장려하는(encourage) 것이 아니라 금지하거나(ban) 제한해야(restrict) 문맥에 맞다.",
    vocab: [
      { word: "durable", meaning: "내구성이 있는, 오래가는" },
      { word: "decompose", meaning: "분해되다, 썩다" },
      { word: "mistake A for B", meaning: "A를 B로 착각하다" },
    ],
  },
  {
    id: "s-blank-01",
    type: "blank",
    difficulty: 3,
    grade: "고1",
    passage: {
      body: `When people talk about great inventions, they often tell the story of a single moment of genius: an apple falls, a light bulb turns on, and the world changes. These stories are memorable, but they hide an important truth. Most breakthroughs are the result of <blank>. Thomas Edison's team tested thousands of materials before finding one that could work as a light bulb filament. The Wright brothers built and crashed glider after glider, carefully recording what went wrong each time. What looks like sudden inspiration from the outside is usually the final step of a long process of trial, error, and small improvements that the public never sees.`,
      translation:
        "사람들이 위대한 발명에 대해 이야기할 때, 흔히 천재성이 번뜩인 한순간의 이야기를 한다. 사과가 떨어지고, 전구에 불이 켜지고, 세상이 바뀐다. 이런 이야기는 기억에 잘 남지만 중요한 진실을 감춘다. 대부분의 획기적 발견은 길고 끈기 있는 일련의 실패의 결과이다. 토머스 에디슨의 팀은 전구 필라멘트로 쓸 수 있는 재료를 찾기 전에 수천 가지 재료를 시험했다. 라이트 형제는 글라이더를 만들고 추락시키기를 반복하면서 매번 무엇이 잘못되었는지 꼼꼼히 기록했다. 밖에서 보기에 갑작스러운 영감처럼 보이는 것은 대개 대중이 결코 보지 못하는 시행착오와 작은 개선의 긴 과정의 마지막 단계이다.",
    },
    content: {
      choices: [
        "lucky accidents that cannot be repeated",
        "a long and patient series of failures",
        "financial support from governments",
        "competition between rival inventors",
        "ideas borrowed from other cultures",
      ],
    },
    answer: { type: "choice", value: 2 },
    rationale:
      "빈칸 뒤 에디슨 팀의 수천 번 실험, 라이트 형제의 반복된 추락, 그리고 마지막 문장의 '시행착오와 작은 개선의 긴 과정'이 빈칸의 근거다. 한순간의 영감이 아니라 끈기 있는 실패의 반복이 획기적 발견을 만든다.",
    vocab: [
      { word: "breakthrough", meaning: "획기적 발견, 돌파구" },
      { word: "trial and error", meaning: "시행착오" },
    ],
  },
  {
    id: "s-blank-02",
    type: "blank",
    difficulty: 5,
    grade: "고3",
    passage: {
      body: `Experts are often surprisingly poor teachers. A professional pianist may struggle to explain to a beginner how to hold her hands, and a skilled programmer may grow impatient when a new colleague asks basic questions. The problem is not a lack of kindness but a quirk of the mind: once we know something, it becomes very difficult to imagine <blank>. Psychologists call this "the curse of knowledge." In one well-known experiment, people were asked to tap out the rhythm of a famous song on a table while a listener tried to guess the song. The tappers predicted that listeners would guess correctly half the time. In reality, listeners succeeded only about one time in forty. The tappers could hear the melody in their heads; the listeners heard only knocks.`,
      translation:
        "전문가는 종종 놀라울 정도로 서투른 교사이다. 전문 피아니스트는 초보자에게 손을 어떻게 두는지 설명하는 데 애를 먹을 수 있고, 숙련된 프로그래머는 새 동료가 기초적인 질문을 하면 짜증을 낼 수 있다. 문제는 친절함의 부족이 아니라 정신의 기이한 특성이다. 일단 무언가를 알게 되면 그것을 모른다는 것이 어떤 것이었는지 상상하기가 매우 어려워진다. 심리학자들은 이것을 '지식의 저주'라고 부른다. 잘 알려진 한 실험에서 사람들은 유명한 노래의 리듬을 탁자에 두드리고, 듣는 사람은 그 노래를 맞히도록 요청받았다. 두드리는 사람들은 듣는 사람이 절반은 맞힐 것이라고 예측했다. 실제로 듣는 사람들은 약 40번에 한 번만 맞혔다. 두드리는 사람들은 머릿속으로 멜로디를 들을 수 있었지만, 듣는 사람들은 두드리는 소리만 들었다.",
    },
    content: {
      choices: [
        "how much effort we put into learning it",
        "what it was like not to know it",
        "why others are interested in it",
        "how it could be used in daily life",
        "who first discovered it",
      ],
    },
    answer: { type: "choice", value: 2 },
    rationale:
      "'지식의 저주'는 알고 나면 모르는 사람의 입장을 상상하지 못하는 현상이다. 두드리는 사람은 멜로디를 머릿속으로 들으므로 그것 없이 소리만 듣는 사람의 상태를 상상하지 못한다.",
    vocab: [
      { word: "quirk", meaning: "기이한 특성, 별난 점" },
      { word: "colleague", meaning: "동료" },
      { word: "curse", meaning: "저주" },
    ],
  },
  {
    id: "s-connector-01",
    type: "connector",
    difficulty: 2,
    grade: "중3",
    passage: {
      body: `Many people think that multitasking makes them more productive. They answer emails during meetings and check messages while writing reports. <blankA>, research suggests the opposite. When we switch between tasks, our brain needs time to refocus, and each switch costs us a little attention. Over a day, these small losses add up to a significant amount of wasted time. <blankB>, people who constantly multitask often make more errors than those who complete one task at a time.`,
      translation:
        "많은 사람들이 멀티태스킹이 자신을 더 생산적으로 만든다고 생각한다. 그들은 회의 중에 이메일에 답하고 보고서를 쓰면서 메시지를 확인한다. (A) 그러나 연구는 그 반대를 시사한다. 과제 사이를 전환할 때 뇌는 다시 집중할 시간이 필요하고, 전환할 때마다 주의력이 조금씩 소모된다. 하루 동안 이 작은 손실들이 쌓여 상당한 시간 낭비가 된다. (B) 게다가 끊임없이 멀티태스킹을 하는 사람들은 한 번에 한 과제를 끝내는 사람들보다 더 많은 실수를 하는 경우가 많다.",
    },
    content: {
      choices: [
        "However … In addition",
        "Therefore … For example",
        "However … Nevertheless",
        "Similarly … In addition",
        "Therefore … In contrast",
      ],
    },
    answer: { type: "choice", value: 1 },
    rationale:
      "(A) 멀티태스킹이 생산적이라는 통념 뒤에 연구는 '반대'를 말하므로 역접 However. (B) 시간 낭비에 더해 실수도 많다는 추가 단점이므로 In addition.",
    vocab: [
      { word: "productive", meaning: "생산적인" },
      { word: "add up to", meaning: "결국 ~이 되다" },
    ],
  },
  {
    id: "s-irrelevant-01",
    type: "irrelevant",
    difficulty: 2,
    grade: "고1",
    passage: {
      body: `Libraries have changed a great deal over the past few decades. <n1>In the past, they were mainly quiet places where people went to borrow books and study in silence. <n2>Today, many libraries offer computer classes, maker spaces with 3D printers, and meeting rooms that community groups can use for free. <n3>Some even lend out unusual items such as musical instruments, cooking tools, and gardening equipment. <n4>Many old library buildings are admired for their beautiful architecture and grand reading rooms. <n5>By expanding their services in these ways, libraries have transformed themselves into lively centers of community life.`,
      translation:
        "도서관은 지난 수십 년 동안 크게 변했다. ① 과거에 도서관은 주로 사람들이 책을 빌리고 조용히 공부하러 가는 조용한 곳이었다. ② 오늘날 많은 도서관은 컴퓨터 수업, 3D 프린터가 있는 메이커 공간, 지역 단체가 무료로 쓸 수 있는 회의실을 제공한다. ③ 일부는 악기, 요리 도구, 원예 장비 같은 특이한 물건까지 빌려준다. ④ 많은 오래된 도서관 건물은 아름다운 건축과 웅장한 열람실로 찬사를 받는다. ⑤ 이렇게 서비스를 확장함으로써 도서관은 활기찬 지역 생활의 중심지로 변모했다.",
    },
    content: { choices: ["①", "②", "③", "④", "⑤"] },
    answer: { type: "choice", value: 4 },
    rationale: "도서관의 역할과 서비스가 변화했다는 흐름에서, 오래된 도서관 건물의 건축미를 다룬 ④는 관계가 없다.",
    vocab: [
      { word: "lend out", meaning: "빌려주다" },
      { word: "transform", meaning: "변모시키다" },
    ],
  },
  {
    id: "s-order-01",
    type: "order",
    difficulty: 3,
    grade: "고1",
    passage: {
      body: "",
      translation:
        "더운 여름날 차가운 물 한 잔을 탁자 위에 두면 곧 유리잔 바깥에 작은 물방울이 생긴다. (B) 많은 사람들은 물이 어떻게든 유리를 통해 새어 나왔다고 생각한다. 그러나 그 물방울은 사실 주변 공기에서 온 것이다. (C) 공기는 항상 눈에 보이지 않는 수증기를 포함하고 있다. 따뜻한 공기가 유리잔의 차가운 표면에 닿으면 바로 옆의 공기가 차가워진다. (A) 이 공기가 차가워지면 더 이상 모든 수증기를 담고 있을 수 없어서 일부 수증기가 다시 액체로 바뀐다. 이 액체가 유리잔에서 보이는 것이다.",
    },
    content: {
      given: {
        text: "When you leave a glass of cold water on a table on a hot summer day, small drops of water soon appear on the outside of the glass.",
      },
      orderParts: [
        { label: "A", text: "As this air cools, it can no longer hold all of its water vapor, and some of the vapor turns back into liquid. This liquid is what you see on the glass." },
        { label: "B", text: "Many people assume that the water has somehow leaked through the glass. However, the drops actually come from the air around it." },
        { label: "C", text: "The air always contains invisible water vapor. When the warm air touches the cold surface of the glass, the air right next to it cools down." },
      ],
      choices: ["(A) - (C) - (B)", "(B) - (A) - (C)", "(B) - (C) - (A)", "(C) - (A) - (B)", "(C) - (B) - (A)"],
    },
    answer: { type: "choice", value: 3 },
    rationale:
      "주어진 글의 물방울 현상 → (B) 흔한 오해와 '실제로는 공기에서 온다' → (C) 공기 속 수증기가 차가운 유리 옆에서 식음 → (A) this air(식은 공기)가 수증기를 더 담지 못해 액체가 됨.",
    vocab: [
      { word: "water vapor", meaning: "수증기" },
      { word: "leak", meaning: "새다" },
    ],
  },
  {
    id: "s-insertion-01",
    type: "insertion",
    difficulty: 4,
    grade: "고2",
    passage: {
      body: `In the 1920s, researchers at a factory near Chicago wanted to find out whether better lighting would make workers more productive. <pos1> They increased the brightness of the lights, and productivity went up. <pos2> Then they dimmed the lights, expecting productivity to fall, but it went up again. <pos3> Puzzled, the researchers tried changing other conditions, such as break times and working hours, and nearly every change led to an improvement. <pos4> Eventually, they concluded that the workers were not reacting to the specific changes at all. <pos5> This phenomenon, now known as the Hawthorne effect, reminds us that being observed can change how people behave.`,
      translation:
        "1920년대에 시카고 근처 한 공장의 연구자들은 더 나은 조명이 노동자를 더 생산적으로 만드는지 알아보고 싶었다. 그들이 조명을 밝게 하자 생산성이 올라갔다. 그다음 생산성이 떨어질 것이라 예상하며 조명을 어둡게 했지만 생산성은 또 올라갔다. 당황한 연구자들은 휴식 시간과 근무 시간 같은 다른 조건을 바꿔 보았고, 거의 모든 변화가 향상으로 이어졌다. 결국 그들은 노동자들이 특정한 변화에 반응한 것이 전혀 아니라고 결론 내렸다. 대신 그들은 단지 누군가 자신에게 관심을 기울이고 있다는 사실에 반응하고 있었다. 오늘날 호손 효과로 알려진 이 현상은 관찰받는 것이 사람의 행동을 바꿀 수 있음을 상기시킨다.",
    },
    content: {
      given: { text: "Instead, they were simply responding to the fact that someone was paying attention to them." },
      choices: ["①", "②", "③", "④", "⑤"],
    },
    answer: { type: "choice", value: 5 },
    rationale:
      "주어진 문장의 Instead는 '노동자들이 특정한 변화에 반응한 것이 아니었다'는 ④ 뒤 문장과 대조를 이루고, '관심을 받는다는 사실'은 ⑤ 뒤 '관찰받는 것이 행동을 바꾼다'는 호손 효과 설명으로 이어진다.",
    vocab: [
      { word: "dim", meaning: "어둡게 하다" },
      { word: "puzzled", meaning: "당황한, 어리둥절한" },
    ],
  },
  {
    id: "s-summary-01",
    type: "summary",
    difficulty: 3,
    grade: "고2",
    passage: {
      body: `In one experiment, researchers gave two groups of people the same chocolate snack. One group was told that the snack was a healthy, low-fat product, while the other group was told nothing about it. Afterwards, the participants were allowed to eat as much as they liked. Those who believed the snack was healthy ate considerably more than the other group, and they also reported feeling hungrier later. Simply labeling the food as healthy seemed to give people permission to eat more and made them feel less satisfied by what they had eaten. The researchers concluded that what we think about our food can shape our eating behavior as much as the food itself.`,
      translation:
        "한 실험에서 연구자들은 두 집단에게 똑같은 초콜릿 간식을 주었다. 한 집단에게는 그 간식이 건강한 저지방 제품이라고 알려 주었고, 다른 집단에게는 아무 말도 하지 않았다. 그 후 참가자들은 원하는 만큼 먹을 수 있었다. 간식이 건강하다고 믿은 사람들은 다른 집단보다 상당히 더 많이 먹었고, 나중에 더 배고프다고 보고했다. 단순히 음식에 건강하다는 이름표를 붙이는 것이 사람들에게 더 먹어도 된다는 허락을 주고 먹은 것에 덜 만족하게 만드는 것 같았다. 연구자들은 음식에 대한 우리의 생각이 음식 자체만큼 식습관을 형성할 수 있다고 결론 내렸다. → 실험에 따르면, 음식에 대한 사람들의 (A) 믿음은 얼마나 먹고 얼마나 배부르게 느끼는지에 (B) 영향을 줄 수 있다.",
    },
    content: {
      given: { text: "According to the experiment, people's <blankA> about a food can <blankB> how much they eat and how full they feel." },
      givenPosition: "bottom",
      choices: ["beliefs … affect", "knowledge … reduce", "memories … measure", "beliefs … hide", "complaints … control"],
    },
    answer: { type: "choice", value: 1 },
    rationale:
      "같은 간식이라도 '건강하다'고 믿은 집단이 더 많이 먹고 더 배고파했으므로, 음식에 대한 믿음(beliefs)이 먹는 양과 포만감에 영향을 준다(affect).",
    vocab: [
      { word: "label", meaning: "이름표를 붙이다, 분류하다" },
      { word: "permission", meaning: "허락" },
    ],
  },
];
