import "server-only";
import { and, asc, desc, eq, ilike, inArray, isNull, ne, notInArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { assignments, passages, questions, submissions, worksheetItems } from "@/db/schema";
import { QUESTION_TYPES } from "@/lib/question-types";

export type BankFilters = {
  category?: string; // mock | naesin | grammar
  types?: string[];
  difficulties?: number[];
  grades?: string[];
  unitIds?: string[];
  grammarIds?: string[];
  source?: "all" | "public" | "academy" | "mine";
  q?: string;
  status?: "approved" | "pending" | "any";
};

/** 이 학원 선생님이 볼 수 있는 문제 조건 */
export function visibleTo(academyId: string, status: "approved" | "pending" | "any" = "approved"): SQL {
  const statusCond =
    status === "any"
      ? inArray(questions.status, ["approved", "pending", "draft"])
      : status === "pending"
        ? inArray(questions.status, ["pending", "draft"])
        : eq(questions.status, "approved");
  return and(
    eq(questions.hidden, false),
    or(
      and(eq(questions.scope, "public"), eq(questions.status, "approved")),
      and(eq(questions.academyId, academyId), statusCond),
    ),
  )!;
}

export function bankWhere(academyId: string, userId: string, f: BankFilters): SQL {
  const conds: SQL[] = [visibleTo(academyId, f.status ?? "approved")];
  if (f.category) conds.push(eq(questions.category, f.category));
  if (f.types?.length) conds.push(inArray(questions.type, f.types));
  if (f.difficulties?.length) conds.push(inArray(questions.difficulty, f.difficulties));
  if (f.grades?.length) conds.push(or(inArray(questions.grade, f.grades), isNull(questions.grade))!);
  if (f.unitIds?.length) conds.push(inArray(questions.textbookUnitId, f.unitIds));
  if (f.grammarIds?.length) conds.push(inArray(questions.grammarPointId, f.grammarIds));
  if (f.source === "public") conds.push(eq(questions.scope, "public"));
  if (f.source === "academy") conds.push(eq(questions.academyId, academyId));
  if (f.source === "mine") conds.push(eq(questions.createdBy, userId));
  if (f.q?.trim()) {
    const like = `%${f.q.trim()}%`;
    conds.push(
      or(
        ilike(sql`${questions.content}->>'instruction'`, like),
        ilike(sql`${questions.content}->>'passage'`, like),
        ilike(passages.body, like),
        ilike(passages.title, like),
      )!,
    );
  }
  return and(...conds)!;
}

export async function searchBank(academyId: string, userId: string, f: BankFilters, page = 1, pageSize = 20) {
  const where = bankWhere(academyId, userId, f);
  const rows = await db
    .select({ q: questions, p: passages })
    .from(questions)
    .leftJoin(passages, eq(passages.id, questions.passageId))
    .where(where)
    .orderBy(desc(questions.createdAt), asc(questions.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(questions)
    .leftJoin(passages, eq(passages.id, questions.passageId))
    .where(where);
  return { rows, total };
}

/** 특정 반에서 이미 출제된 문제 id */
export async function usedQuestionIdsForClass(classId: string) {
  const rows = await db
    .selectDistinct({ id: worksheetItems.questionId })
    .from(worksheetItems)
    .innerJoin(assignments, eq(assignments.worksheetId, worksheetItems.worksheetId))
    .where(eq(assignments.classId, classId));
  return rows.map((r) => r.id);
}

/** 학생이 이미 푼 문제 id */
export async function solvedQuestionIdsForStudent(studentId: string) {
  const rows = await db
    .selectDistinct({ id: worksheetItems.questionId })
    .from(worksheetItems)
    .innerJoin(submissions, eq(submissions.worksheetId, worksheetItems.worksheetId))
    .where(and(eq(submissions.studentId, studentId), ne(submissions.status, "in_progress")));
  return rows.map((r) => r.id);
}

export type Candidate = { id: string; type: string; difficulty: number; passageId: string | null; points: number };

export async function candidates(where: SQL, exclude: string[] = []) {
  const conds = [where];
  if (exclude.length) conds.push(notInArray(questions.id, exclude));
  return db
    .select({ id: questions.id, type: questions.type, difficulty: questions.difficulty, passageId: questions.passageId, points: questions.points })
    .from(questions)
    .leftJoin(passages, eq(passages.id, questions.passageId))
    .where(and(...conds));
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 세트 문항(장문·복합)은 같은 지문끼리 묶어서 고른다 */
const SET_TYPES = new Set(["long_title", "long_vocab", "set_order", "set_reference", "set_content"]);

export function pickBalanced(pool: Candidate[], count: number, types?: string[]): Candidate[] {
  // 그룹 만들기
  const groups: Candidate[][] = [];
  const byPassage = new Map<string, Candidate[]>();
  for (const c of pool) {
    if (c.passageId && SET_TYPES.has(c.type)) {
      const g = byPassage.get(c.passageId) ?? [];
      g.push(c);
      byPassage.set(c.passageId, g);
    } else groups.push([c]);
  }
  groups.push(...byPassage.values());

  // 유형별 라운드로빈으로 고르게
  const order = types?.length ? types : [...new Set(pool.map((c) => c.type))];
  const buckets = new Map<string, Candidate[][]>();
  for (const g of shuffle(groups)) {
    const key = g[0].type;
    const b = buckets.get(key) ?? [];
    b.push(g);
    buckets.set(key, b);
  }
  const keys = shuffle([...new Set([...order.filter((t) => buckets.has(t)), ...buckets.keys()])]);
  const picked: Candidate[] = [];
  let progress = true;
  while (picked.length < count && progress) {
    progress = false;
    for (const k of keys) {
      const b = buckets.get(k);
      const g = b?.shift();
      if (!g) continue;
      if (picked.length + g.length > count && picked.length > 0) continue;
      picked.push(...g);
      progress = true;
      if (picked.length >= count) break;
    }
  }
  return sortLikeExam(picked);
}

/** 시험지 순서: 유형 정의 순서 → 같은 지문끼리 */
export function sortLikeExam<T extends { type: string; passageId: string | null }>(items: T[]): T[] {
  const idx = (t: string) => {
    const i = QUESTION_TYPES.findIndex((d) => d.code === t);
    return i === -1 ? 999 : i;
  };
  const setFirst = new Map<string, number>();
  for (const it of items) if (it.passageId && SET_TYPES.has(it.type)) setFirst.set(it.passageId, Math.min(setFirst.get(it.passageId) ?? 999, idx(it.type)));
  const key = (it: T) => (it.passageId && SET_TYPES.has(it.type) ? setFirst.get(it.passageId)! : idx(it.type));
  return [...items].sort((a, b) => key(a) - key(b) || (a.passageId ?? "").localeCompare(b.passageId ?? "") || idx(a.type) - idx(b.type));
}
