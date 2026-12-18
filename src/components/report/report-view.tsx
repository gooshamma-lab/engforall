import type { ReportData } from "@/lib/types";
import { RateBars, TrendLine } from "@/components/charts";
import { cn } from "@/components/ui";

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "up" | "down" }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</div>
      {sub ? <div className={cn("mt-0.5 text-xs", tone === "up" ? "text-emerald-600" : tone === "down" ? "text-red-600" : "text-slate-500")}>{sub}</div> : null}
    </div>
  );
}

export function ReportView({ data, comment, logoUrl }: { data: ReportData; comment?: string | null; logoUrl?: string | null }) {
  const diff = data.avgScorePct != null && data.prevAvgScorePct != null ? data.avgScorePct - data.prevAvgScorePct : null;
  const hwRate = data.assignmentsTotal ? Math.round((data.assignmentsDone / data.assignmentsTotal) * 100) : null;
  return (
    <div className="space-y-5">
      <header className="rounded-2xl bg-navy p-6 text-white">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="h-6 w-auto rounded bg-white p-0.5" />
          ) : null}
          {data.academyName}
          {data.className ? ` · ${data.className}` : ""}
        </div>
        <h1 className="mt-2 text-2xl font-bold">{data.studentName} 학생 학습 리포트</h1>
        <p className="mt-1 text-sm text-slate-300">{data.periodLabel}</p>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="숙제 완료" value={hwRate != null ? `${hwRate}%` : "-"} sub={data.assignmentsTotal ? `${data.assignmentsDone}/${data.assignmentsTotal}개` : "이번 기간 숙제 없음"} />
        <Kpi
          label="숙제 평균 점수"
          value={data.avgScorePct != null ? `${data.avgScorePct}점` : "-"}
          sub={diff != null ? `지난 기간보다 ${diff >= 0 ? "▲" : "▼"} ${Math.abs(diff)}점` : "100점 환산"}
          tone={diff != null ? (diff >= 0 ? "up" : "down") : undefined}
        />
        <Kpi label="푼 문제" value={`${data.solved}`} sub={data.correctRate != null ? `정답률 ${data.correctRate}%` : undefined} />
        <Kpi label="공부한 날" value={`${data.studyDays}일`} sub={`현재 연속 ${data.streak}일`} />
      </div>

      {data.predictedGrade ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          모의고사 유형 정답률로 본 <b>예상 등급은 {data.predictedGrade}등급</b>이에요. (독해 정답률 기준 추정치)
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-[15px] font-bold text-slate-900">숙제 점수 흐름</h2>
        <div className="mt-3">
          <TrendLine points={data.trend.map((t) => ({ label: t.date ? new Date(t.date).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric", timeZone: "Asia/Seoul" }) : "", title: t.title, pct: t.pct }))} />
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-[15px] font-bold text-slate-900">잘하고 있어요 👍</h2>
          <p className="mt-2 text-sm text-slate-700">{data.strongTypes.length ? data.strongTypes.join(", ") : "문제를 더 풀면 강점 유형을 알려 드릴게요."}</p>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-[15px] font-bold text-slate-900">더 연습이 필요해요 💪</h2>
          <p className="mt-2 text-sm text-slate-700">
            {data.weakTypes.length
              ? data.weakTypes.join(", ")
              : data.watchTypes?.length
                ? "아직 뚜렷하게 약한 유형은 없어요."
                : "특별히 약한 유형이 없어요."}
          </p>
          {data.watchTypes?.length ? (
            <p className="mt-1.5 text-xs text-slate-500">
              푼 문제가 적어 판단은 이르지만 틀린 유형: <span className="text-slate-700">{data.watchTypes.join(", ")}</span>
            </p>
          ) : null}
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-[15px] font-bold text-slate-900">유형별 정답률</h2>
        <p className="text-xs text-slate-500">오른쪽 작은 숫자는 푼 문제 수</p>
        <div className="mt-3">
          <RateBars rows={data.byType.map((t) => ({ key: t.type, label: t.label, total: t.total, correct: t.correct, rate: t.total ? (t.correct / t.total) * 100 : 0 }))} emptyText="이 기간에 푼 문제가 없어요." />
        </div>
      </section>

      {comment ? (
        <section className="rounded-xl border border-brand-200 bg-brand-50 p-5">
          <h2 className="text-[15px] font-bold text-brand-900">선생님 한마디</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800">{comment}</p>
        </section>
      ) : null}
    </div>
  );
}
