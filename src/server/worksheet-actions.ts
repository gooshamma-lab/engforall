"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, asc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { questions, worksheetItems, worksheets } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { newId } from "@/lib/ids";
import { MOCK_EXAM_SLOTS, MOCK_THREE_POINT_NOS, TYPE_MAP } from "@/lib/question-types";
import { bankWhere, candidates, pickBalanced, shuffle, sortLikeExam, usedQuestionIdsForClass, visibleTo } from "./bank";
import { worksheetFor } from "./access";
import type { ActionState } from "@/components/forms";

const all = (fd: FormData, k: string) => fd.getAll(k).map(String).filter(Boolean);

async function insertWorksheet(opts: {
  academyId: string;
  userId: string;
  title: string;
  kind: string;
  items: { id: string; points: number }[];
  recipe?: unknown;
}) {
  const id = newId();
  const total = opts.items.reduce((s, i) => s + i.points, 0);
  await db.insert(worksheets).values({
    id,
    academyId: opts.academyId,
    createdBy: opts.userId,
    title: opts.title,
    kind: opts.kind,
    settings: { columns: 2, recipe: opts.recipe },
    questionCount: opts.items.length,
    totalPoints: total,
  });
  if (opts.items.length)
    await db.insert(worksheetItems).values(opts.items.map((it, i) => ({ id: newId(), worksheetId: id, questionId: it.id, order: i + 1, points: it.points })));
  return id;
}

async function recountWorksheet(id: string) {
  const [r] = await db
    .select({ n: sql<number>`count(*)::int`, total: sql<number>`coalesce(sum(${worksheetItems.points}),0)::int` })
    .from(worksheetItems)
    .where(eq(worksheetItems.worksheetId, id));
  await db.update(worksheets).set({ questionCount: r.n, totalPoints: r.total }).where(eq(worksheets.id, id));
}

/** 문제은행 장바구니로 시험지 만들기 */
export async function createWorksheetFromIds(title: string, ids: string[]): Promise<ActionState> {
  const ctx = await getTeacherContext();
  if (!ids.length) return { error: "담은 문제가 없어요." };
  const rows = await db
    .select({ id: questions.id, type: questions.type, passageId: questions.passageId, points: questions.points })
    .from(questions)
    .where(and(inArray(questions.id, ids.slice(0, 200)), visibleTo(ctx.academy.id, "any")));
  const ordered = ids.map((id) => rows.find((r) => r.id === id)).filter(Boolean) as typeof rows;
  const id = await insertWorksheet({
    academyId: ctx.academy.id,
    userId: ctx.user.id,
    title: title.trim() || "새 시험지",
    kind: "normal",
    items: ordered.map((r) => ({ id: r.id, points: r.points })),
  });
  return { ok: true, data: { id } };
}

/** 조건 자동 출제 */
export async function autoGenerate(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const title = String(fd.get("title") ?? "").trim() || "자동 출제 시험지";
  const scope = String(fd.get("scope") ?? "mock");
  const count = Math.min(60, Math.max(1, Number(fd.get("count") ?? 20)));
  const types = all(fd, "types");
  const difficulties = all(fd, "difficulty").map(Number);
  const grades = all(fd, "grade");
  const unitIds = all(fd, "unit");
  const grammarIds = all(fd, "grammar");
  const excludeClass = String(fd.get("excludeClass") ?? "");
  const source = (String(fd.get("source") ?? "all") as "all" | "public" | "academy");

  if (scope === "mock" && !types.length) return { error: "유형을 하나 이상 골라 주세요." };
  if (scope === "naesin" && !unitIds.length) return { error: "교과서 단원을 하나 이상 골라 주세요." };
  if (scope === "grammar" && !grammarIds.length) return { error: "문법 단원을 하나 이상 골라 주세요." };

  const where = bankWhere(ctx.academy.id, ctx.user.id, {
    types: types.length ? types : undefined,
    difficulties: difficulties.length ? difficulties : undefined,
    grades: grades.length ? grades : undefined,
    unitIds: scope === "naesin" ? unitIds : undefined,
    grammarIds: scope === "grammar" ? grammarIds : undefined,
    category: scope === "mock" ? undefined : undefined,
    source,
  });
  const exclude = excludeClass ? await usedQuestionIdsForClass(excludeClass) : [];
  const pool = await candidates(where, exclude);
  if (!pool.length)
    return { error: "조건에 맞는 문제가 없어요. 난이도·학년 조건을 넓히거나 [문제 만들기]에서 AI로 문제를 만들어 보세요." };
  const picked = pickBalanced(pool, count, types.length ? types : undefined);
  const id = await insertWorksheet({
    academyId: ctx.academy.id,
    userId: ctx.user.id,
    title,
    kind: "normal",
    items: picked.map((p) => ({ id: p.id, points: p.points })),
    recipe: { scope, types, difficulties, grades, unitIds, grammarIds, count },
  });
  const short = picked.length < count ? `&short=${count - picked.length}` : "";
  redirect(`/t/worksheets/${id}?created=1${short}`);
}

/** 실전 모의고사 (독해 18~45번) */
export async function generateMockExam(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const title = String(fd.get("title") ?? "").trim() || "실전 모의고사 (독해)";
  const grades = all(fd, "grade");
  const excludeClass = String(fd.get("excludeClass") ?? "");
  const exclude = new Set(excludeClass ? await usedQuestionIdsForClass(excludeClass) : []);

  const base = bankWhere(ctx.academy.id, ctx.user.id, { grades: grades.length ? grades : undefined });
  const pool = (await candidates(base)).filter((c) => !exclude.has(c.id));
  const byType = new Map<string, typeof pool>();
  for (const c of shuffle(pool)) {
    const arr = byType.get(c.type) ?? [];
    arr.push(c);
    byType.set(c.type, arr);
  }
  const used = new Set<string>();
  const items: { id: string; points: number }[] = [];
  const missing: number[] = [];

  // 세트 지문 고르기
  const pickSet = (typesNeeded: string[]) => {
    const byPassage = new Map<string, typeof pool>();
    for (const c of pool) if (c.passageId && typesNeeded.includes(c.type)) byPassage.set(c.passageId, [...(byPassage.get(c.passageId) ?? []), c]);
    const ok = shuffle([...byPassage.values()]).find((g) => typesNeeded.every((t) => g.some((c) => c.type === t)));
    return ok ? typesNeeded.map((t) => ok.find((c) => c.type === t)!) : null;
  };
  const longSet = pickSet(["long_title", "long_vocab"]);
  const compSet = pickSet(["set_order", "set_reference", "set_content"]);

  for (const slot of MOCK_EXAM_SLOTS) {
    const pts = MOCK_THREE_POINT_NOS.has(slot.no) ? 3 : 2;
    let q: { id: string } | undefined;
    if (slot.no === 41 || slot.no === 42) q = longSet?.[slot.no - 41];
    else if (slot.no >= 43) q = compSet?.[slot.no - 43];
    else q = (byType.get(slot.type) ?? []).find((c) => !used.has(c.id));
    if (!q) {
      missing.push(slot.no);
      continue;
    }
    used.add(q.id);
    items.push({ id: q.id, points: pts });
  }
  if (!items.length) return { error: "실전 모의고사를 구성할 문제가 부족해요." };
  const id = await insertWorksheet({
    academyId: ctx.academy.id,
    userId: ctx.user.id,
    title,
    kind: "mock",
    items,
    recipe: { mock: true, grades, missing },
  });
  redirect(`/t/worksheets/${id}?created=1${missing.length ? `&missing=${missing.join(",")}` : ""}`);
}

async function itemWithSheet(itemId: string) {
  const ctx = await getTeacherContext();
  const item = await db.query.worksheetItems.findFirst({ where: eq(worksheetItems.id, itemId) });
  if (!item) throw new Error("not found");
  const ws = await worksheetFor(ctx, item.worksheetId);
  if (!ws) throw new Error("forbidden");
  return { ctx, item, ws };
}

async function renumber(worksheetId: string) {
  const items = await db.select().from(worksheetItems).where(eq(worksheetItems.worksheetId, worksheetId)).orderBy(asc(worksheetItems.order));
  for (const [i, it] of items.entries()) if (it.order !== i + 1) await db.update(worksheetItems).set({ order: i + 1 }).where(eq(worksheetItems.id, it.id));
}

export async function moveItem(itemId: string, dir: -1 | 1) {
  const { item, ws } = await itemWithSheet(itemId);
  const items = await db.select().from(worksheetItems).where(eq(worksheetItems.worksheetId, ws.id)).orderBy(asc(worksheetItems.order));
  const idx = items.findIndex((i) => i.id === item.id);
  const j = idx + dir;
  if (j < 0 || j >= items.length) return;
  const other = items[j];
  await db.update(worksheetItems).set({ order: other.order }).where(eq(worksheetItems.id, item.id));
  await db.update(worksheetItems).set({ order: item.order }).where(eq(worksheetItems.id, other.id));
  revalidatePath(`/t/worksheets/${ws.id}`);
}

export async function removeItem(itemId: string) {
  const { ws, item } = await itemWithSheet(itemId);
  await db.delete(worksheetItems).where(eq(worksheetItems.id, item.id));
  await renumber(ws.id);
  await recountWorksheet(ws.id);
  revalidatePath(`/t/worksheets/${ws.id}`);
}

export async function setItemPoints(itemId: string, points: number) {
  const { ws, item } = await itemWithSheet(itemId);
  await db
    .update(worksheetItems)
    .set({ points: Math.max(0, Math.min(100, Math.round(points))) })
    .where(eq(worksheetItems.id, item.id));
  await recountWorksheet(ws.id);
  revalidatePath(`/t/worksheets/${ws.id}`);
}

/** 같은 유형·비슷한 난이도의 다른 문제로 교체 */
export async function swapItem(itemId: string): Promise<ActionState> {
  const { ctx, item, ws } = await itemWithSheet(itemId);
  const cur = await db.query.questions.findFirst({ where: eq(questions.id, item.questionId) });
  if (!cur) return { error: "문제를 찾을 수 없어요." };
  if (["long_title", "long_vocab", "set_order", "set_reference", "set_content"].includes(cur.type))
    return { error: "장문 세트 문항은 하나씩 교체할 수 없어요. 삭제 후 다시 추가해 주세요." };
  const inSheet = (await db.select({ id: worksheetItems.questionId }).from(worksheetItems).where(eq(worksheetItems.worksheetId, ws.id))).map((r) => r.id);
  const near = [cur.difficulty - 1, cur.difficulty, cur.difficulty + 1].filter((d) => d >= 1 && d <= 5);
  const base = and(visibleTo(ctx.academy.id), eq(questions.type, cur.type), notInArray(questions.id, inSheet))!;
  let pool = await db
    .select({ id: questions.id, difficulty: questions.difficulty })
    .from(questions)
    .where(and(base, inArray(questions.difficulty, near)));
  if (!pool.length) pool = await db.select({ id: questions.id, difficulty: questions.difficulty }).from(questions).where(base);
  if (!pool.length) return { error: `교체할 수 있는 '${TYPE_MAP[cur.type]?.label ?? cur.type}' 문제가 더 없어요.` };
  const same = pool.filter((p) => p.difficulty === cur.difficulty);
  const next = shuffle(same.length ? same : pool)[0];
  await db.update(worksheetItems).set({ questionId: next.id }).where(eq(worksheetItems.id, item.id));
  revalidatePath(`/t/worksheets/${ws.id}`);
  return { ok: true };
}

export async function addQuestionsToWorksheet(worksheetId: string, ids: string[]): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const ws = await worksheetFor(ctx, worksheetId);
  if (!ws) return { error: "시험지를 찾을 수 없어요." };
  const existing = await db.select().from(worksheetItems).where(eq(worksheetItems.worksheetId, ws.id));
  const have = new Set(existing.map((e) => e.questionId));
  const rows = await db
    .select({ id: questions.id, points: questions.points, type: questions.type, passageId: questions.passageId })
    .from(questions)
    .where(and(inArray(questions.id, ids), visibleTo(ctx.academy.id, "any")));
  const add = rows.filter((r) => !have.has(r.id));
  let order = existing.length;
  if (add.length)
    await db.insert(worksheetItems).values(add.map((r) => ({ id: newId(), worksheetId: ws.id, questionId: r.id, order: ++order, points: r.points })));
  await recountWorksheet(ws.id);
  revalidatePath(`/t/worksheets/${ws.id}`);
  return { ok: true, message: `${add.length}문항을 추가했어요.` };
}

export async function sortWorksheet(worksheetId: string) {
  const ctx = await getTeacherContext();
  const ws = await worksheetFor(ctx, worksheetId);
  if (!ws) return;
  const items = await db
    .select({ id: worksheetItems.id, type: questions.type, passageId: questions.passageId })
    .from(worksheetItems)
    .innerJoin(questions, eq(questions.id, worksheetItems.questionId))
    .where(eq(worksheetItems.worksheetId, ws.id));
  const sorted = sortLikeExam(items);
  for (const [i, it] of sorted.entries()) await db.update(worksheetItems).set({ order: i + 1 }).where(eq(worksheetItems.id, it.id));
  revalidatePath(`/t/worksheets/${ws.id}`);
}

export async function renameWorksheet(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const ws = await worksheetFor(ctx, String(fd.get("id")));
  if (!ws) return { error: "시험지를 찾을 수 없어요." };
  const title = String(fd.get("title") ?? "").trim();
  if (!title) return { error: "제목을 입력해 주세요." };
  await db.update(worksheets).set({ title: title.slice(0, 80) }).where(eq(worksheets.id, ws.id));
  revalidatePath(`/t/worksheets/${ws.id}`);
  return { ok: true, message: "저장했어요." };
}

export async function duplicateWorksheet(worksheetId: string) {
  const ctx = await getTeacherContext();
  const ws = await worksheetFor(ctx, worksheetId);
  if (!ws) return;
  const items = await db.select().from(worksheetItems).where(eq(worksheetItems.worksheetId, ws.id)).orderBy(asc(worksheetItems.order));
  const id = await insertWorksheet({
    academyId: ctx.academy.id,
    userId: ctx.user.id,
    title: `${ws.title} (사본)`,
    kind: ws.kind,
    items: items.map((i) => ({ id: i.questionId, points: i.points })),
  });
  redirect(`/t/worksheets/${id}`);
}

export async function archiveWorksheet(worksheetId: string) {
  const ctx = await getTeacherContext();
  const ws = await worksheetFor(ctx, worksheetId);
  if (!ws) return;
  await db.update(worksheets).set({ archived: true }).where(eq(worksheets.id, ws.id));
  redirect("/t/worksheets");
}
