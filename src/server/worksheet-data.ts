import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { passages, questions, worksheetItems, worksheets } from "@/db/schema";
import type { PView, QView } from "@/components/question/question-view";

export type SheetItem = {
  itemId: string;
  order: number;
  points: number;
  q: QView & {
    difficulty: number;
    passageId: string | null;
    category: string;
    grade: string | null;
    textbookUnitId: string | null;
    grammarPointId: string | null;
    status: string;
    scope: string;
    attempts: number;
    corrects: number;
  };
  passage: PView | null;
};

export async function loadWorksheet(id: string) {
  const ws = await db.query.worksheets.findFirst({ where: eq(worksheets.id, id) });
  if (!ws) return null;
  const items = await loadItems(id);
  return { ws, items };
}

export async function loadItems(worksheetId: string): Promise<SheetItem[]> {
  const rows = await db
    .select({ item: worksheetItems, q: questions, p: passages })
    .from(worksheetItems)
    .innerJoin(questions, eq(questions.id, worksheetItems.questionId))
    .leftJoin(passages, eq(passages.id, questions.passageId))
    .where(eq(worksheetItems.worksheetId, worksheetId))
    .orderBy(asc(worksheetItems.order));
  return rows.map(({ item, q, p }) => ({
    itemId: item.id,
    order: item.order,
    points: item.points,
    q: {
      id: q.id,
      type: q.type,
      format: q.format,
      content: q.content,
      answer: q.answer,
      explanation: q.explanation,
      difficulty: q.difficulty,
      passageId: q.passageId,
      category: q.category,
      grade: q.grade,
      textbookUnitId: q.textbookUnitId,
      grammarPointId: q.grammarPointId,
      status: q.status,
      scope: q.scope,
      attempts: q.attempts,
      corrects: q.corrects,
    },
    passage: p ? { id: p.id, body: p.body, parts: p.parts, translation: p.translation, vocab: p.vocab } : null,
  }));
}

export async function loadQuestionsByIds(ids: string[]) {
  if (!ids.length) return [];
  const rows = await db
    .select({ q: questions, p: passages })
    .from(questions)
    .leftJoin(passages, eq(passages.id, questions.passageId))
    .where(inArray(questions.id, ids));
  const map = new Map(rows.map((r) => [r.q.id, r]));
  return ids.map((id) => map.get(id)).filter(Boolean) as typeof rows;
}

/**
 * 같은 지문을 공유하는 연속 문항을 묶는다 (시험지에 지문을 한 번만 출력).
 * 문제 전용 지문(content.passage)이 있으면 묶지 않는다.
 */
export type SheetGroup = { passage: PView | null; items: (SheetItem & { no: number })[]; shared: boolean };

export function groupItems(items: SheetItem[], startNo = 1): SheetGroup[] {
  const groups: SheetGroup[] = [];
  let no = startNo;
  for (const it of items) {
    const numbered = { ...it, no: no++ };
    const pid = it.q.passageId;
    const canShare = !!pid && !it.q.content.passage;
    const last = groups[groups.length - 1];
    if (canShare && last && last.shared && last.passage?.id === pid) {
      last.items.push(numbered);
      continue;
    }
    // 다음 문항도 같은 지문인지는 나중에 판단: 일단 shared 후보로 만든다
    groups.push({ passage: it.passage, items: [numbered], shared: canShare });
  }
  // 문항 1개짜리 shared 그룹은 일반 문항으로 취급
  for (const g of groups) if (g.items.length === 1) g.shared = false;
  return groups;
}

export function rangeLabel(g: SheetGroup) {
  const a = g.items[0].no;
  const b = g.items[g.items.length - 1].no;
  return a === b ? `${a}` : `${a}~${b}`;
}
