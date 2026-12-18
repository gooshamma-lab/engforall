import type { ChartSpec } from "@/lib/types";

/**
 * 도표 문제용 막대그래프 (SVG).
 * 시험 문항은 정확한 수치를 읽어야 하므로 모든 막대에 값을 표시한다 (일반 차트와 다른 의도적 예외).
 * 색: 검증된 범주형 팔레트 1~3번 슬롯. 계열이 4개 이상이면 앞의 3개만 그린다.
 */
const SERIES = ["#257de0", "#f47230", "#00b894"];
const TEXT = "#191919";
const TEXT2 = "#666666";
const GRID = "#e5e7eb";

function niceMax(v: number) {
  if (v <= 0) return 10;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * pow;
}

function fmt(n: number) {
  return Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(1);
}

export function ChartView({ spec }: { spec: ChartSpec }) {
  const series = spec.series.slice(0, 3);
  const cats = spec.categories;
  const all = series.flatMap((s) => s.values);
  const max = niceMax(Math.max(...all, 0) * 1.08);
  const ticks = 5;

  const W = 560;
  const H = 300;
  const m = { top: series.length > 1 ? 44 : 24, right: 12, bottom: 40, left: 44 };
  const pw = W - m.left - m.right;
  const ph = H - m.top - m.bottom;
  const band = pw / cats.length;
  const gap = 2;
  const barW = Math.min(24, (band * 0.7 - gap * (series.length - 1)) / series.length);
  const groupW = barW * series.length + gap * (series.length - 1);
  const y = (v: number) => m.top + ph - (v / max) * ph;

  return (
    <figure className="my-3">
      <figcaption className="mb-1 text-center text-[13px] font-semibold text-slate-800">
        {spec.title}
        {spec.unit ? <span className="ml-1 font-normal text-slate-500">(단위: {spec.unit})</span> : null}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-[560px]" role="img" aria-label={spec.title}>
        {series.length > 1 ? (
          <g transform={`translate(${m.left}, 10)`}>
            {series.map((s, i) => (
              <g key={s.name} transform={`translate(${i * 130}, 0)`}>
                <rect width="12" height="12" rx="3" fill={SERIES[i]} />
                <text x="18" y="10.5" fontSize="12.5" fill={TEXT}>
                  {s.name}
                </text>
              </g>
            ))}
          </g>
        ) : null}
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const v = (max / ticks) * i;
          return (
            <g key={i}>
              <line x1={m.left} x2={W - m.right} y1={y(v)} y2={y(v)} stroke={GRID} strokeWidth="1" />
              <text x={m.left - 6} y={y(v) + 4} fontSize="11" textAnchor="end" fill={TEXT2} style={{ fontVariantNumeric: "tabular-nums" }}>
                {fmt(v)}
              </text>
            </g>
          );
        })}
        {cats.map((c, ci) => {
          const gx = m.left + band * ci + (band - groupW) / 2;
          return (
            <g key={c}>
              {series.map((s, si) => {
                const v = s.values[ci] ?? 0;
                const x = gx + si * (barW + gap);
                const top = y(v);
                const h = Math.max(0, m.top + ph - top);
                const r = Math.min(4, h);
                // 위쪽만 둥근 막대
                const d = `M${x},${m.top + ph} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${m.top + ph} Z`;
                return (
                  <g key={s.name}>
                    <path d={d} fill={SERIES[si]}>
                      <title>{`${c} · ${s.name}: ${fmt(v)}${spec.unit ? ` ${spec.unit}` : ""}`}</title>
                    </path>
                    <text x={x + barW / 2} y={top - 4} fontSize="10.5" textAnchor="middle" fill={TEXT} style={{ fontVariantNumeric: "tabular-nums" }}>
                      {fmt(v)}
                    </text>
                  </g>
                );
              })}
              <text x={m.left + band * ci + band / 2} y={H - m.bottom + 18} fontSize="12" textAnchor="middle" fill={TEXT}>
                {c}
              </text>
            </g>
          );
        })}
        <line x1={m.left} x2={W - m.right} y1={m.top + ph} y2={m.top + ph} stroke="#9ca3af" strokeWidth="1" />
      </svg>
    </figure>
  );
}
