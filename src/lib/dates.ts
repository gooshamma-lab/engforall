/** 한국 시간 기준 날짜 유틸 */
const KST = "Asia/Seoul";

export function kstDate(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: KST, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function addDays(date: string, n: number): string {
  const d = new Date(date + "T00:00:00+09:00");
  d.setUTCDate(d.getUTCDate() + n);
  return kstDate(d);
}

export function fmtDate(d: Date | string | null | undefined, withTime = false): string {
  if (!d) return "-";
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: KST,
    month: "numeric",
    day: "numeric",
    weekday: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  }).format(date);
}

export function fmtFullDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("ko-KR", { timeZone: KST, year: "numeric", month: "long", day: "numeric" }).format(date);
}

export function relativeDue(due: Date | null | undefined): { label: string; tone: "danger" | "warn" | "muted" } {
  if (!due) return { label: "마감 없음", tone: "muted" };
  const diff = due.getTime() - Date.now();
  if (diff < 0) return { label: "마감됨", tone: "danger" };
  const h = diff / 36e5;
  if (h < 24) return { label: `${Math.max(1, Math.round(h))}시간 남음`, tone: "warn" };
  return { label: `${Math.ceil(h / 24)}일 남음`, tone: "muted" };
}

/** datetime-local 입력값(KST) → Date */
export function parseKstLocal(v: string | null | undefined): Date | null {
  if (!v) return null;
  const d = new Date(v.length === 16 ? `${v}:00+09:00` : `${v}+09:00`);
  return isNaN(d.getTime()) ? null : d;
}

/** Date → datetime-local 입력값(KST) */
export function toKstLocal(d: Date): string {
  const s = new Intl.DateTimeFormat("sv-SE", {
    timeZone: KST, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(d);
  return s.replace(" ", "T");
}

/** "방금", "5분 전", "3시간 전", "어제", 그 이상은 날짜 */
export function fmtRelative(d: Date | string, now: Date = new Date()): string {
  const t = typeof d === "string" ? new Date(d) : d;
  const s = Math.round((now.getTime() - t.getTime()) / 1000);
  if (s < 60) return "방금";
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  if (kstDate(t) === addDays(kstDate(now), -1)) return "어제";
  return fmtDate(t);
}

/** 요청 시점의 현재 시각(ms). 서버 컴포넌트는 요청마다 새로 그려지므로 렌더 중에 읽어도 된다. */
export function nowMs(): number {
  return Date.now();
}
