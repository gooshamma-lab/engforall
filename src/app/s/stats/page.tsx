import type { Metadata } from "next";
import { getStudentContext } from "@/lib/session";
import { fmtDate } from "@/lib/dates";
import { activityCalendar, predictGrade, scoreTrend, topicStats, typeStats } from "@/server/analytics";
import { ActivityGrid, RateBars, TrendLine } from "@/components/charts";
import { Card, CardHeader, Stat, cn } from "@/components/ui";

export const metadata: Metadata = { title: "내 기록" };

const BADGES = [
  { code: "streak3", icon: "🔥", label: "3일 연속", test: (s: Ctx) => s.best >= 3 },
  { code: "streak7", icon: "🏅", label: "7일 연속", test: (s: Ctx) => s.best >= 7 },
  { code: "streak30", icon: "👑", label: "30일 연속", test: (s: Ctx) => s.best >= 30 },
  { code: "solve100", icon: "💯", label: "100문제", test: (s: Ctx) => s.solved >= 100 },
  { code: "solve500", icon: "🚀", label: "500문제", test: (s: Ctx) => s.solved >= 500 },
  { code: "perfect", icon: "🎯", label: "만점", test: (s: Ctx) => s.perfect },
];
type Ctx = { best: number; solved: number; perfect: boolean };

export default async function StatsPage() {
  const ctx = await getStudentContext();
  const [types, topics, trend, pred, cal] = await Promise.all([
    typeStats(ctx.user.id),
    topicStats(ctx.user.id),
    scoreTrend(ctx.user.id),
    predictGrade(ctx.user.id),
    activityCalendar(ctx.user.id, 28),
  ]);
  const solved = types.reduce((a, b) => a + b.total, 0);
  const correct = types.reduce((a, b) => a + b.correct, 0);
  const bctx: Ctx = { best: ctx.user.bestStreak, solved, perfect: trend.some((t) => t.pct >= 100) };
  const weak = types.filter((t) => t.total >= 3).sort((a, b) => a.rate - b.rate).slice(0, 3);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900 md:text-2xl">내 기록</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="푼 문제" value={solved.toLocaleString()} sub={solved ? `정답률 ${Math.round((correct / solved) * 100)}%` : undefined} />
        <Stat label="연속 학습" value={`${ctx.user.streak}일`} sub={`최고 ${ctx.user.bestStreak}일`} />
        <Stat label="포인트" value={ctx.user.points.toLocaleString()} />
        <Stat
          label="예상 등급"
          value={pred.grade ? `${pred.grade}등급` : "-"}
          sub={pred.grade ? `모의고사 유형 ${pred.answered}문제 기준` : `모의고사 유형 ${pred.needed - pred.answered}문제 더 풀면 보여요`}
        />
      </div>

      {weak.length ? (
        <Card className="p-5">
          <h2 className="text-[15px] font-bold text-slate-900">이번 주 집중할 유형</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {weak.map((w) => (
              <a key={w.type} href={`/s/practice`} className="rounded-full bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700">
                {w.label} · {Math.round(w.rate)}%
              </a>
            ))}
          </div>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="성적 추이" />
            <div className="px-5 py-4">
              <TrendLine points={trend.map((t) => ({ label: t.at ? fmtDate(t.at).replace(/\(.+\)/, "") : "", title: t.title, pct: t.pct }))} />
            </div>
          </Card>
          <Card>
            <CardHeader title="유형별 정답률" desc="오른쪽 작은 숫자는 푼 문제 수" />
            <div className="px-5 py-4">
              <RateBars rows={types.map((t) => ({ key: t.type, ...t }))} emptyText="문제를 풀면 유형별 정답률이 보여요." />
            </div>
          </Card>
          {topics.grammar.length ? (
            <Card>
              <CardHeader title="문법 항목별" />
              <div className="px-5 py-4">
                <RateBars rows={topics.grammar.map((g) => ({ key: g.id, label: g.name, total: g.total, correct: g.correct, rate: g.rate }))} />
              </div>
            </Card>
          ) : null}
        </div>
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 text-[15px] font-bold text-slate-900">최근 4주</h2>
            <ActivityGrid days={cal} />
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 text-[15px] font-bold text-slate-900">배지</h2>
            <div className="grid grid-cols-3 gap-2">
              {BADGES.map((b) => {
                const got = b.test(bctx);
                return (
                  <div key={b.code} className={cn("rounded-xl p-2 text-center", got ? "bg-amber-50" : "bg-slate-50 opacity-50 grayscale")}>
                    <div className="text-2xl">{b.icon}</div>
                    <div className="mt-0.5 text-[11px] font-semibold text-slate-700">{b.label}</div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
