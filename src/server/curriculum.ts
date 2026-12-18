import "server-only";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { grammarPoints, textbookUnits, textbooks } from "@/db/schema";

export async function getTextbooksWithUnits() {
  const tbs = await db.select().from(textbooks).orderBy(asc(textbooks.sortOrder), asc(textbooks.grade), asc(textbooks.title));
  const units = await db.select().from(textbookUnits).orderBy(asc(textbookUnits.order));
  return tbs.map((t) => ({ ...t, units: units.filter((u) => u.textbookId === t.id) }));
}

export async function getGrammarTree() {
  const all = await db.select().from(grammarPoints).orderBy(asc(grammarPoints.order));
  const roots = all.filter((g) => !g.parentId);
  return roots.map((r) => ({ ...r, children: all.filter((g) => g.parentId === r.id) }));
}

export async function getUnitMap() {
  const tbs = await getTextbooksWithUnits();
  const m = new Map<string, string>();
  for (const t of tbs) for (const u of t.units) m.set(u.id, `${t.title} · ${u.title}`);
  return m;
}
