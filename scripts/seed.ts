/**
 * 기본 콘텐츠 시드: 문법 단원, 샘플 교재, 샘플 문제.
 *   pnpm db:seed
 * 여러 번 실행해도 안전하다 (id 기준 upsert).
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { sql } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { TYPE_MAP } from "../src/lib/question-types";
import { wordCount } from "../src/lib/markup";
import { GRAMMAR_POINTS } from "../src/db/seed/grammar";
import { MOCK_A } from "../src/db/seed/mock-a";
import { SET_PASSAGES_A, SET_QUESTIONS_A } from "../src/db/seed/sets-a";
import { SAMPLE_TEXTBOOKS, SAMPLE_UNITS, TEXTBOOK_PASSAGES, TEXTBOOK_QUESTIONS } from "../src/db/seed/textbook-a";
import { GRAMMAR_QUESTIONS } from "../src/db/seed/grammar-q";
import { MOCK_B } from "../src/db/seed/mock-b";
import { MOCK_C } from "../src/db/seed/mock-c";
import type { SeedPassage, SeedQuestion } from "../src/db/seed/types";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");
const client = postgres(url, { prepare: false, max: 1 });
const db = drizzle(client, { schema, casing: "snake_case" });

const SHARED_PASSAGES: SeedPassage[] = [...SET_PASSAGES_A, ...TEXTBOOK_PASSAGES];
const QUESTIONS: SeedQuestion[] = [...MOCK_A, ...SET_QUESTIONS_A, ...TEXTBOOK_QUESTIONS, ...GRAMMAR_QUESTIONS, ...MOCK_B, ...MOCK_C];

async function upsertPassage(p: SeedPassage) {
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
  await db.insert(schema.passages).values(row).onConflictDoUpdate({ target: schema.passages.id, set: row });
}

async function main() {
  console.log("▶ grammar points");
  for (const [i, g] of GRAMMAR_POINTS.entries()) {
    const row = { id: g.id, name: g.name, parentId: g.parentId ?? null, level: g.level, order: i };
    await db.insert(schema.grammarPoints).values(row).onConflictDoUpdate({ target: schema.grammarPoints.id, set: row });
  }

  console.log("▶ textbooks");
  for (const t of SAMPLE_TEXTBOOKS) {
    await db.insert(schema.textbooks).values(t).onConflictDoUpdate({ target: schema.textbooks.id, set: t });
  }
  for (const u of SAMPLE_UNITS) {
    await db.insert(schema.textbookUnits).values(u).onConflictDoUpdate({ target: schema.textbookUnits.id, set: u });
  }

  console.log("▶ passages");
  for (const p of SHARED_PASSAGES) await upsertPassage(p);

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
        await upsertPassage({ ...q.passage, id: passageId, grade: q.passage.grade ?? q.grade, textbookUnitId: q.passage.textbookUnitId ?? q.textbookUnitId });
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
      content: { instruction: def.instruction, ...q.content } as schema_QuestionContent,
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
    await db.insert(schema.questions).values(row).onConflictDoUpdate({ target: schema.questions.id, set: { ...row, updatedAt: new Date() } });
  }

  console.log("▶ word lists");
  for (const p of TEXTBOOK_PASSAGES) {
    if (!p.vocab?.length) continue;
    const listId = `wl-${p.id}`;
    const unit = SAMPLE_UNITS.find((u) => u.id === p.textbookUnitId);
    const list = { id: listId, scope: "public", title: `${unit?.title ?? p.title} 단어장`, grade: p.grade ?? null, textbookUnitId: p.textbookUnitId ?? null, passageId: p.id };
    await db.insert(schema.wordLists).values(list).onConflictDoUpdate({ target: schema.wordLists.id, set: list });
    await db.delete(schema.words).where(sql`${schema.words.listId} = ${listId}`);
    await db.insert(schema.words).values(p.vocab.map((v, i) => ({ id: `${listId}-${i}`, listId, word: v.word, meaning: v.meaning, order: i })));
  }

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.questions);
  console.log(`✔ done. questions in DB: ${count}`);
  await client.end();
}

type schema_QuestionContent = import("../src/lib/types").QuestionContent;

main().catch(async (e) => {
  console.error(e);
  await client.end();
  process.exit(1);
});
