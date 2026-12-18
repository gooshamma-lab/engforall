import { cn } from "./ui";

/** 유형별 정답률 막대 (한 계열 → 범례 없음, 값은 텍스트 색) */
export function RateBars({
  rows,
  emptyText = "아직 데이터가 없어요.",
  weakBelow = 60,
}: {
  rows: { key: string; label: string; total: number; correct: number; rate: number }[];
  emptyText?: string;
  weakBelow?: number;
}) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-slate-400">{emptyText}</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.key} className="grid grid-cols-[minmax(0,9rem)_1fr_4.5rem] items-center gap-3 text-sm" title={`${r.label}: ${r.correct}/${r.total} 정답`}>
          <span className="truncate text-slate-700">
            {r.label}
            {r.total >= 3 && r.rate < weakBelow ? <span className="ml-1 rounded bg-red-50 px-1 text-[11px] font-semibold text-red-600">약점</span> : null}
          </span>
          <div className="relative h-4 rounded-sm bg-slate-100">
            <div className="absolute inset-y-0 left-0 rounded-r-[4px] bg-brand-500" style={{ width: `${Math.max(1.5, r.rate)}%` }} />
          </div>
          <span className="text-right tabular-nums text-slate-900">
            <b>{Math.round(r.rate)}%</b> <span className="text-xs text-slate-400">{r.total}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** 점수 추이 꺾은선 (0~100%) */
export function TrendLine({ points, height = 180 }: { points: { label: string; title: string; pct: number }[]; height?: number }) {
  if (points.length === 0) return <p className="py-6 text-center text-sm text-slate-400">채점이 끝난 숙제가 생기면 추이가 보여요.</p>;
  const W = 640;
  const H = height;
  const pad = { l: 34, r: 14, t: 14, b: 26 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const x = (i: number) => pad.l + (points.length === 1 ? iw / 2 : (iw * i) / (points.length - 1));
  const y = (v: number) => pad.t + ih * (1 - v / 100);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.pct).toFixed(1)}`).join(" ");
  const step = Math.max(1, Math.ceil(points.length / 8));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="점수 추이">
      {[0, 25, 50, 75, 100].map((g) => (
        <g key={g}>
          <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} stroke="#e2e8f0" strokeWidth={1} />
          <text x={pad.l - 6} y={y(g) + 4} textAnchor="end" fontSize={11} fill="#666666">
            {g}
          </text>
        </g>
      ))}
      <path d={path} fill="none" stroke="#257de0" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={i} className="group">
          <circle cx={x(i)} cy={y(p.pct)} r={14} fill="transparent" />
          <circle cx={x(i)} cy={y(p.pct)} r={4.5} fill="#257de0" stroke="#fff" strokeWidth={2} />
          <title>{`${p.label} ${p.title}: ${Math.round(p.pct)}%`}</title>
          {i % step === 0 || i === points.length - 1 ? (
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill="#666666">
              {p.label}
            </text>
          ) : null}
        </g>
      ))}
      {/* 마지막 값만 직접 표시 */}
      <text x={x(points.length - 1)} y={y(points[points.length - 1].pct) - 10} textAnchor="middle" fontSize={12} fontWeight={700} fill="#191919">
        {Math.round(points[points.length - 1].pct)}%
      </text>
    </svg>
  );
}

/** 최근 4주 학습 달력 */
export function ActivityGrid({ days }: { days: { date: string; solved: number }[] }) {
  const level = (n: number) => (n === 0 ? 0 : n < 10 ? 1 : n < 25 ? 2 : 3);
  const colors = ["bg-slate-100", "bg-brand-200", "bg-brand-400", "bg-brand-700"];
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((d) => (
          <div
            key={d.date}
            title={`${d.date}: ${d.solved}문제`}
            className={cn("aspect-square rounded-[4px]", colors[level(d.solved)])}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 text-[11px] text-slate-500">
        적음 {colors.map((c) => <span key={c} className={cn("h-2.5 w-2.5 rounded-[3px]", c)} />)} 많음
      </div>
    </div>
  );
}
