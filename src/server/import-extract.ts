import "server-only";
import { unzipSync, strFromU8 } from "fflate";

export const MAX_IMPORT_BYTES = 8 * 1024 * 1024;

type Item = { str: string; x: number; y: number; width: number; height: number; fontSize: number };

/** 같은 줄(y가 비슷한) 글자 조각을 모아 한 줄로 */
function linesOf(items: Item[]): string[] {
  const sorted = [...items].filter((i) => i.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: { y: number; size: number; parts: Item[] }[] = [];
  for (const it of sorted) {
    const last = lines[lines.length - 1];
    const tol = Math.max(2, (it.fontSize || 10) * 0.45);
    if (last && Math.abs(last.y - it.y) <= tol) last.parts.push(it);
    else lines.push({ y: it.y, size: it.fontSize || 10, parts: [it] });
  }
  const out: string[] = [];
  let prevY: number | null = null;
  for (const l of lines) {
    // 줄 간격이 크게 벌어지면 문단 나눔
    if (prevY !== null && prevY - l.y > l.size * 2.1) out.push("");
    prevY = l.y;
    const parts = l.parts.sort((a, b) => a.x - b.x);
    let s = "";
    let end = -Infinity;
    for (const p of parts) {
      const gap = p.x - end;
      s += s && gap > (p.fontSize || 10) * 0.2 && !s.endsWith(" ") && !p.str.startsWith(" ") ? " " + p.str : p.str;
      end = p.x + p.width;
    }
    out.push(s.trimEnd());
  }
  return out;
}

/** 2단 편집된 시험지는 왼쪽 단 → 오른쪽 단 순서로 읽는다 */
function pageText(items: Item[]): string {
  const xs = items.filter((i) => i.str.trim());
  if (xs.length < 20) return linesOf(xs).join("\n");
  const minX = Math.min(...xs.map((i) => i.x));
  const maxX = Math.max(...xs.map((i) => i.x + i.width));
  const mid = (minX + maxX) / 2;
  const left = xs.filter((i) => i.x + i.width <= mid + 4);
  const right = xs.filter((i) => i.x >= mid - 4);
  const span = xs.filter((i) => i.x < mid - 4 && i.x + i.width > mid + 4);
  const twoCol = left.length > xs.length * 0.25 && right.length > xs.length * 0.25 && span.length < xs.length * 0.15;
  if (!twoCol) return linesOf(xs).join("\n");
  // 위쪽 제목(가운데를 걸친 줄)은 먼저, 나머지는 단별로
  const colTop = Math.max(...[...left, ...right].map((i) => i.y));
  const header = span.filter((i) => i.y >= colTop - 2);
  const footer = span.filter((i) => i.y < colTop - 2);
  return [linesOf(header).join("\n"), linesOf(left).join("\n"), linesOf(right).join("\n"), linesOf(footer).join("\n")].filter(Boolean).join("\n\n");
}

async function pdfText(buf: Uint8Array) {
  const { extractTextItems, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(buf);
  const { items } = await extractTextItems(pdf);
  return items.map((page) => pageText(page as Item[])).join("\n\n");
}

function decodeXml(s: string) {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");
}

/** HWPX(한글 2014+ 개방형 문서): zip 안의 Contents/section*.xml */
function hwpxText(buf: Uint8Array) {
  const files = unzipSync(buf, { filter: (f) => /^Contents\/section\d+\.xml$/i.test(f.name) });
  const names = Object.keys(files).sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]));
  const out: string[] = [];
  for (const n of names) {
    const xml = strFromU8(files[n]);
    for (const p of xml.matchAll(/<hp:p[\s>][\s\S]*?<\/hp:p>/g)) {
      const t = [...p[0].matchAll(/<hp:t(?:\s[^>]*)?>([\s\S]*?)<\/hp:t>/g)]
        .map((m) => decodeXml(m[1].replace(/<hp:tab[^>]*\/>/g, "\t").replace(/<hp:lineBreak[^>]*\/>/g, "\n").replace(/<[^>]+>/g, "")))
        .join("");
      out.push(t);
    }
  }
  return out.join("\n");
}

/** HWP 5.0 바이너리: hwp.js로 문단·표·글상자 속 글자를 꺼낸다 */
async function hwpText(buf: Uint8Array) {
  const { parse } = await import("hwp.js");
  const doc = parse(buf, { type: "buffer" });
  const out: string[] = [];
  const seen = new WeakSet<object>();
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const n of node) visit(n);
      return;
    }
    const o = node as Record<string, unknown>;
    if (Array.isArray(o.content) && Array.isArray(o.shapeBuffer)) {
      // 문단
      const text = (o.content as { type: number; value: unknown }[])
        .map((c) => (c.type === 0 ? (typeof c.value === "string" ? c.value : c.value === 9 ? "\t" : "") : ""))
        .join("");
      out.push(text);
      visit(o.controls);
      return;
    }
    for (const k of ["sections", "content", "controls", "items", "children", "paragraphs", "list", "cells", "rows"]) visit(o[k]);
  };
  visit(doc.sections);
  return out.join("\n");
}

/** 업로드 파일 → 텍스트 */
export async function extractFileText(name: string, buf: Uint8Array): Promise<string> {
  const lower = name.toLowerCase();
  const isZip = buf[0] === 0x50 && buf[1] === 0x4b;
  const isPdf = buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46;
  const isCfb = buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0;
  if (isPdf || lower.endsWith(".pdf")) return pdfText(buf);
  if (isZip) return hwpxText(buf);
  if (isCfb || lower.endsWith(".hwp")) return hwpText(buf);
  if (lower.endsWith(".txt")) return new TextDecoder("utf-8").decode(buf);
  throw new Error("지원하지 않는 파일이에요. PDF, HWP, HWPX, TXT 파일을 올려 주세요.");
}
