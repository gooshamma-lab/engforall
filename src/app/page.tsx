import Link from "next/link";
import { redirect } from "next/navigation";
import { APP } from "@/lib/config";
import { getCurrentUser, homePathFor } from "@/lib/session";
import { LinkButton } from "@/components/ui";
import { Logo } from "@/components/logo";
import { QUESTION_TYPES } from "@/lib/question-types";

export default async function Landing() {
  const u = await getCurrentUser();
  if (u) redirect(homePathFor(u.role));

  const mockTypes = QUESTION_TYPES.filter((t) => t.category === "mock");
  const writingTypes = QUESTION_TYPES.filter((t) => t.group === "서술형");

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="flex items-center gap-2">
            <LinkButton href="/login" variant="ghost" size="sm">
              로그인
            </LinkButton>
            <LinkButton href="/signup" size="sm">
              무료로 시작
            </LinkButton>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute inset-0 opacity-30 [background:radial-gradient(60%_60%_at_80%_10%,#3d6aee_0%,transparent_60%)]" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-[1.1fr_1fr] md:py-28">
          <div>
            <p className="mb-4 inline-flex rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-brand-200">
              베타 기간 무료 · 중1~고3 영어
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              영어 시험지 만들고,
              <br />
              숙제 내고, 채점까지
              <br />
              <span className="text-brand-300">한 번에.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-300">
              모의고사 18~45번 전 유형, 교과서 단원별 내신 변형, 서술형까지. 조건만 고르면 시험지가 완성되고, 학생은
              폰으로 풀고, 채점·오답 클리닉·학부모 리포트는 자동으로 만들어집니다.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/signup?role=teacher" size="lg" className="bg-white !text-navy hover:bg-brand-50">
                선생님으로 시작하기
              </LinkButton>
              <LinkButton href="/signup?role=student" size="lg" variant="outline" className="border-white/30 bg-transparent !text-white hover:bg-white/10">
                학생 혼자 공부하기
              </LinkButton>
            </div>
            <p className="mt-4 text-sm text-slate-400">
              학원에서 받은 아이디가 있나요?{" "}
              <Link href="/login?tab=student" className="font-semibold text-white underline underline-offset-4">
                학생 아이디로 로그인
              </Link>
            </p>
          </div>
          <HeroPreview />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">선생님의 하루가 가벼워집니다</h2>
        <p className="mt-3 text-center text-slate-500">출제 → 숙제 → 채점 → 분석 → 클리닉까지 이어지는 흐름</p>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            ["🧩", "조건만 고르면 자동 출제", "유형·난이도·단원·문법 포인트·문항 수를 고르면 시험지가 채워집니다. 마음에 안 드는 문제는 하나씩 교체."],
            ["🖨️", "실제 시험지 같은 2단 PDF", "학원 로고와 반 이름이 들어간 2단 시험지, 빠른 정답표, 해설지를 바로 인쇄."],
            ["📱", "온라인 풀이 + 종이 OMR", "학생은 폰으로 풀거나, 종이로 풀고 답만 입력하면 자동 채점."],
            ["✍️", "서술형 AI 1차 채점", "조건 영작은 AI가 점수와 이유를 제안하고, 선생님은 확인만."],
            ["🎯", "오답 쌍둥이 클리닉", "틀린 문제와 같은 유형·난이도의 다른 지문 문제로 클리닉 숙제를 한 번에."],
            ["📊", "학부모 리포트 링크", "유형별 정답률, 성적 추이, 예상 등급을 담은 리포트를 링크 하나로 전달."],
          ].map(([icon, title, desc]) => (
            <div key={title} className="rounded-2xl border border-slate-200 p-6">
              <div className="text-3xl">{icon}</div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">모의고사부터 내신 서술형까지</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="font-bold text-slate-800">모의고사·수능 독해 전 유형</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {mockTypes.map((t) => (
                  <span key={t.code} className="rounded-full bg-white px-3 py-1 text-sm text-slate-700 ring-1 ring-slate-200">
                    {t.mockNo ? <b className="mr-1 text-brand-700">{t.mockNo}</b> : null}
                    {t.label}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h3 className="font-bold text-slate-800">내신 대비</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                <li>· 교과서 단원을 고르면 본문 기반 변형 문제 출제</li>
                <li>· 서술형: {writingTypes.map((t) => t.label).join(", ")}</li>
                <li>· 문법 단원별 문제 (to부정사, 관계사, 가정법 …)</li>
                <li>· 단어장과 단어 시험</li>
                <li>· 선생님이 직접 만든 문제·기존 문제 붙여넣기 등록</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-20 text-center">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">지금은 베타 기간이라 모든 기능이 무료입니다</h2>
        <p className="mt-3 text-slate-500">학원·과외 선생님, 혼자 공부하는 학생 모두 바로 시작할 수 있어요.</p>
        <div className="mt-8 flex justify-center gap-3">
          <LinkButton href="/signup?role=teacher" size="lg">
            선생님 가입
          </LinkButton>
          <LinkButton href="/signup?role=student" size="lg" variant="outline">
            학생 가입
          </LinkButton>
        </div>
      </section>

      <footer className="border-t border-slate-100 py-10 text-sm text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5">
          <span>
            © {new Date().getFullYear()} {APP.fullName}
          </span>
          <div className="flex gap-4">
            <Link href="/legal/terms">이용약관</Link>
            <Link href="/legal/privacy" className="font-semibold text-slate-700">
              개인정보처리방침
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function HeroPreview() {
  return (
    <div className="hidden rounded-2xl bg-white p-5 text-slate-900 shadow-2xl md:block">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <div className="text-xs font-semibold text-slate-500">고2 A반 · 주간 테스트</div>
          <div className="font-bold">빈칸 추론 집중 10문항</div>
        </div>
        <span className="rounded-md bg-brand-50 px-2 py-1 text-xs font-bold text-brand-700">난이도 중상</span>
      </div>
      <div className="mt-4 text-sm font-semibold">31. 다음 빈칸에 들어갈 말로 가장 적절한 것은?</div>
      <p className="passage mt-2 text-[0.92rem]">
        Most people assume that creativity is a matter of sudden insight. Yet those who study creative work find that
        breakthroughs usually come only after long periods of <span className="mk-blank">&nbsp;</span>. A composer
        writes hundreds of forgettable melodies before one of them lasts.
      </p>
      <ol className="mt-3 space-y-1 text-sm text-slate-700">
        <li>① quiet rest</li>
        <li className="font-semibold text-brand-700">② persistent effort</li>
        <li>③ public praise</li>
        <li>④ careful imitation</li>
        <li>⑤ lucky accidents</li>
      </ol>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-lg bg-slate-50 p-2">
          <div className="text-lg font-bold text-slate-900">24/26</div>제출
        </div>
        <div className="rounded-lg bg-slate-50 p-2">
          <div className="text-lg font-bold text-emerald-600">78%</div>평균
        </div>
        <div className="rounded-lg bg-slate-50 p-2">
          <div className="text-lg font-bold text-red-500">빈칸</div>취약
        </div>
      </div>
    </div>
  );
}
