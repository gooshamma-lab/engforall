/**
 * 영어 시험지용 경량 마크업.
 *
 *   <u>…</u>            밑줄
 *   <u1>…</u1> ~ <u5>   ①~⑤ 번호 밑줄
 *   <ua>…</ua> ~ <ue>   (a)~(e) 밑줄
 *   <b>…</b>            굵게
 *   <blank>             빈칸
 *   <blankA> ~ <blankC> (A)~(C) 빈칸
 *   <pickA>x / y</pickA> (A) [x / y] 어법·어휘 선택
 *   <pos1> ~ <pos5>     ( ① ) 문장 삽입 위치
 *   <n1> ~ <n5>         ① 문장 번호 (무관한 문장)
 *   빈 줄               문단 나눔
 */

export type MarkupNode =
  | { t: "text"; v: string }
  | { t: "u"; label?: string; children: MarkupNode[] }
  | { t: "b"; children: MarkupNode[] }
  | { t: "blank"; label?: string }
  | { t: "pick"; label: string; children: MarkupNode[] }
  | { t: "pos"; n: number }
  | { t: "num"; n: number }
  | { t: "br" };

export const CIRCLED = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩"];

const TAG_RE = /<(\/?)(u[1-5a-e]?|b|blank[A-C]?|pick[A-C]|pos[1-5]|n[1-5])\s*\/?>/g;

type Frame = { node: Extract<MarkupNode, { children: MarkupNode[] }> | null; tag: string; children: MarkupNode[] };

function pushText(target: MarkupNode[], s: string) {
  if (!s) return;
  const lines = s.split("\n");
  lines.forEach((line, i) => {
    if (i > 0) target.push({ t: "br" });
    if (line) target.push({ t: "text", v: line });
  });
}

/** 한 문단을 노드 트리로 파싱 */
export function parseInline(src: string): MarkupNode[] {
  const root: Frame = { node: null, tag: "", children: [] };
  const stack: Frame[] = [root];
  let last = 0;
  TAG_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TAG_RE.exec(src))) {
    const top = stack[stack.length - 1];
    pushText(top.children, src.slice(last, m.index));
    last = m.index + m[0].length;
    const closing = m[1] === "/";
    const tag = m[2];

    if (tag.startsWith("blank")) {
      if (!closing) top.children.push({ t: "blank", label: tag.length > 5 ? tag.slice(5) : undefined });
      continue;
    }
    if (tag.startsWith("pos")) {
      if (!closing) top.children.push({ t: "pos", n: Number(tag.slice(3)) });
      continue;
    }
    if (/^n[1-5]$/.test(tag)) {
      if (!closing) top.children.push({ t: "num", n: Number(tag.slice(1)) });
      continue;
    }

    if (closing) {
      // 가장 가까운 같은 태그까지 닫는다 (잘못된 중첩은 관대하게 처리)
      const idx = [...stack].reverse().findIndex((f) => f.tag === tag);
      if (idx === -1) continue;
      const depth = stack.length - 1 - idx;
      while (stack.length - 1 >= depth && stack.length > 1) {
        const f = stack.pop()!;
        f.node!.children = f.children;
        stack[stack.length - 1].children.push(f.node!);
      }
      continue;
    }

    let node: Frame["node"];
    if (tag === "b") node = { t: "b", children: [] };
    else if (tag.startsWith("pick")) node = { t: "pick", label: tag.slice(4), children: [] };
    else {
      const k = tag.slice(1);
      let label: string | undefined;
      if (/^[1-5]$/.test(k)) label = CIRCLED[Number(k) - 1];
      else if (/^[a-e]$/.test(k)) label = `(${k})`;
      node = { t: "u", label, children: [] };
    }
    stack.push({ node, tag, children: [] });
  }
  pushText(stack[stack.length - 1].children, src.slice(last));
  // 닫히지 않은 태그 정리
  while (stack.length > 1) {
    const f = stack.pop()!;
    f.node!.children = f.children;
    stack[stack.length - 1].children.push(f.node!);
  }
  return root.children;
}

/** 문단 단위로 나눠 파싱 */
export function parseMarkup(src: string): MarkupNode[][] {
  return (src ?? "")
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(parseInline);
}

/** 마크업 제거 (AI 입력, 단어 수 계산용) */
export function stripMarkup(src: string, opts: { keepLabels?: boolean } = {}): string {
  if (!src) return "";
  return src
    .replace(/<u([1-5])>/g, (_, n) => (opts.keepLabels ? CIRCLED[Number(n) - 1] : ""))
    .replace(/<u([a-e])>/g, (_, c) => (opts.keepLabels ? `(${c})` : ""))
    .replace(/<blank([A-C])?\s*\/?>/g, (_, l) => (l ? `(${l}) _____` : "_____"))
    .replace(/<pick([A-C])>/g, (_, l) => `(${l}) [`)
    .replace(/<\/pick[A-C]>/g, "]")
    .replace(/<pos([1-5])\s*\/?>/g, (_, n) => (opts.keepLabels ? `( ${CIRCLED[Number(n) - 1]} )` : ""))
    .replace(/<n([1-5])\s*\/?>/g, (_, n) => (opts.keepLabels ? CIRCLED[Number(n) - 1] : ""))
    .replace(/<\/?(u[1-5a-e]?|b)>/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();
}

export function wordCount(src: string) {
  const s = stripMarkup(src);
  return s ? s.split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length : 0;
}

/** 열림/닫힘 태그 짝 검사 (AI 결과 검증용) */
export function validateMarkup(src: string): string[] {
  const errors: string[] = [];
  const pairs = ["u", "u1", "u2", "u3", "u4", "u5", "ua", "ub", "uc", "ud", "ue", "b", "pickA", "pickB", "pickC"];
  for (const p of pairs) {
    const open = (src.match(new RegExp(`<${p}>`, "g")) ?? []).length;
    const close = (src.match(new RegExp(`</${p}>`, "g")) ?? []).length;
    if (open !== close) errors.push(`<${p}> 태그 짝이 맞지 않음 (${open}/${close})`);
  }
  return errors;
}
