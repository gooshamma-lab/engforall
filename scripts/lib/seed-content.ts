/**
 * 기본 콘텐츠: 문법 단원, 샘플 교재, 공개 샘플 문제(자체 창작 지문).
 * scripts/seed.ts(수동, 덮어쓰기)와 scripts/setup-db.ts(배포 시 자동, 없는 것만 추가)가 함께 쓴다.
 */
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import * as schema from "../../src/db/schema";
import { TYPE_MAP } from "../../src/lib/question-types";
import { wordCount } from "../../src/lib/markup";
import type { QuestionContent } from "../../src/lib/types";
import { GRAMMAR_POINTS } from "../../src/db/seed/grammar";
import { MOCK_A } from "../../src/db/seed/mock-a";
import { SET_PASSAGES_A, SET_QUESTIONS_A } from "../../src/db/seed/sets-a";
import { SAMPLE_TEXTBOOKS, SAMPLE_UNITS, TEXTBOOK_PASSAGES, TEXTBOOK_QUESTIONS } from "../../src/db/seed/textbook-a";
import { GRAMMAR_QUESTIONS } from "../../src/db/seed/grammar-q";
import { MOCK_B } from "../../src/db/seed/mock-b";
import { MOCK_C } from "../../src/db/seed/mock-c";
import type { SeedPassage, SeedQuestion } from "../../src/db/seed/types";

export type SeedDb = PostgresJsDatabase<typeof schema>;

const SHARED_PASSAGES: SeedPassage[] = [...SET_PASSAGES_A, ...TEXTBOOK_PASSAGES];
const QUESTIONS: SeedQuestion[] = [...MOCK_A, ...SET_QUESTIONS_A, ...TEXTBOOK_QUESTIONS, ...GRAMMAR_QUESTIONS, ...MOCK_B, ...MOCK_C];

async function upsertPassage(db: SeedDb, p: SeedPassage, keep: boolean) {
  const text = [p.body, ...(p.parts ?? []).map((x) => x.text)].join(" ");
  const row = {
    id: p.id,
    scope: "public",
    title: p.title ?? null,
    body: p.body,
    parts: p.parts ?? null,
    translation: p.translation,
    vocab: p.vocab ?? null,
    source: p.textbookUnitId ? "textbook" : "seed",
    textbookUnitId: p.textbookUnitId ?? null,
    grade: p.grade ?? null,
    wordCount: wordCount(text),
    status: "approved",
  };
  const q = db.insert(schema.passages).values(row);
  await (keep ? q.onConflictDoNothing() : q.onConflictDoUpdate({ target: schema.passages.id, set: row }));
}

export async function seedContent(db: SeedDb, opts: { keepExisting?: boolean } = {}) {
  const keep = !!opts.keepExisting;
  console.log("▶ grammar points");
  for (const [i, g] of GRAMMAR_POINTS.entries()) {
    const row = { id: g.id, name: g.name, parentId: g.parentId ?? null, level: g.level, order: i };
    await db.insert(schema.grammarPoints).values(row).onConflictDoUpdate({ target: schema.grammarPoints.id, set: row });
  }

  console.log("▶ textbooks");
  for (const t of SAMPLE_TEXTBOOKS) {
    const q = db.insert(schema.textbooks).values(t);
    await (keep ? q.onConflictDoNothing() : q.onConflictDoUpdate({ target: schema.textbooks.id, set: t }));
  }
  for (const u of SAMPLE_UNITS) {
    const q = db.insert(schema.textbookUnits).values(u);
    await (keep ? q.onConflictDoNothing() : q.onConflictDoUpdate({ target: schema.textbookUnits.id, set: u }));
  }

  console.log("▶ passages");
  for (const p of SHARED_PASSAGES) await upsertPassage(db, p, keep);

  console.log("▶ questions");
  const ids = new Set<string>();
  for (const q of QUESTIONS) {
    if (ids.has(q.id)) throw new Error(`중복 id: ${q.id}`);
    ids.add(q.id);
    const def = TYPE_MAP[q.type];
    if (!def) throw new Error(`알 수 없는 유형: ${q.type} (${q.id})`);

    let passageId = q.passageRef ?? null;
    let translationInExplanation: string | undefined;
    if (q.passage) {
      if (q.passage.body.trim() || q.passage.parts?.length) {
        passageId = q.passage.id ?? `p-${q.id}`;
        await upsertPassage(db, { ...q.passage, id: passageId, grade: q.passage.grade ?? q.grade, textbookUnitId: q.passage.textbookUnitId ?? q.textbookUnitId }, keep);
      } else {
        translationInExplanation = q.passage.translation;
      }
    }
    if (q.answer.type === "choice" && (q.answer.value < 1 || q.answer.value > 5)) throw new Error(`정답 범위 오류: ${q.id}`);

    const row = {
      id: q.id,
      passageId,
      type: q.type,
      format: def.format,
      category: q.category ?? def.category,
      difficulty: q.difficulty,
      grade: q.grade ?? null,
      content: { instruction: def.instruction, ...q.content } as QuestionContent,
      answer: q.answer,
      explanation: { rationale: q.rationale, vocab: q.vocab, translation: translationInExplanation },
      grammarPointId: q.grammarPointId ?? null,
      textbookUnitId: q.textbookUnitId ?? null,
      tags: q.tags ?? null,
      scope: "public",
      status: "approved",
      source: "seed",
      points: def.points,
    };
    // keep 모드(배포 시 자동 실행): 운영자가 고친 문제를 덮어쓰지 않고 없는 문제만 넣는다
    const ins = db.insert(schema.questions).values(row);
    await (keep ? ins.onConflictDoNothing() : ins.onConflictDoUpdate({ target: schema.questions.id, set: { ...row, updatedAt: new Date() } }));
  }

  console.log("▶ word lists");
  for (const p of TEXTBOOK_PASSAGES) {
    if (!p.vocab?.length) continue;
    const listId = `wl-${p.id}`;
    const unit = SAMPLE_UNITS.find((u) => u.id === p.textbookUnitId);
    const list = { id: listId, scope: "public", title: `${unit?.title ?? p.title} 단어장`, grade: p.grade ?? null, textbookUnitId: p.textbookUnitId ?? null, passageId: p.id };
    if (keep) {
      const exists = await db.select({ id: schema.wordLists.id }).from(schema.wordLists).where(sql`${schema.wordLists.id} = ${listId}`);
      if (exists.length) continue;
    }
    await db.insert(schema.wordLists).values(list).onConflictDoUpdate({ target: schema.wordLists.id, set: list });
    await db.delete(schema.words).where(sql`${schema.words.listId} = ${listId}`);
    await db.insert(schema.words).values(p.vocab.map((v, i) => ({ id: `${listId}-${i}`, listId, word: v.word, meaning: v.meaning, order: i })));
  }

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.questions);
  console.log(`✔ seed done. questions in DB: ${count}`);
}
