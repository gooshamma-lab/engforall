import "server-only";
import { and, asc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { questions, wordLists, words } from "@/db/schema";
import { newId } from "@/lib/ids";
import { TYPE_MAP } from "@/lib/question-types";
import type { QuestionAnswer, QuestionContent } from "@/lib/types";
import { shuffle } from "./bank";

/** 볼 수 있는 단어장: 공용 + 내 학원 */
export function listsVisibleTo(academyIds: string[]) {
  return academyIds.length ? or(eq(wordLists.scope, "public"), inArray(wordLists.academyId, academyIds))! : eq(wordLists.scope, "public");
}

export async function loadWords(listIds: string[]) {
  if (!listIds.length) return [];
  return db.select().from(words).where(inArray(words.listId, listIds)).orderBy(asc(words.listId), asc(words.order));
}

/**
 * 단어 시험 문제 만들기. 시험용 문제는 문제은행 검색에 나오지 않도록 hidden.
 * kind: meaning(뜻 고르기) | spelling(영단어 쓰기) | mixed
 */
export async function buildVocabQuestions(opts: {
  listIds: string[];
  kind: "meaning" | "spelling" | "mixed";
  count: number;
  createdBy: string;
  academyId: string | null;
}) {
  const all = await loadWords(opts.listIds);
  if (all.length < 2) return [];
  const pool = shuffle(all).slice(0, Math.min(opts.count, all.length));
  const meaningsAll = [...new Set(all.map((w) => w.meaning))];
  const created: { id: string; type: string; passageId: null; points: number }[] = [];
  for (const [i, w] of pool.entries()) {
    const kind = opts.kind === "mixed" ? (i % 2 ? "spelling" : "meaning") : opts.kind;
    let type: string;
    let content: QuestionContent;
    let answer: QuestionAnswer;
    if (kind === "meaning" && meaningsAll.length >= 3) {
      type = "vocab_meaning";
      const distract = shuffle(meaningsAll.filter((m) => m !== w.meaning)).slice(0, 4);
      const choices = shuffle([w.meaning, ...distract]);
      content = { instruction: TYPE_MAP[type].instruction, passage: `<b>${w.word}</b>`, choices };
      answer = { type: "choice", value: choices.indexOf(w.meaning) + 1 };
    } else {
      type = "vocab_spelling";
      content = { instruction: TYPE_MAP[type].instruction, passage: `${w.meaning}  ( ${w.word[0]}${"_ ".repeat(Math.max(1, w.word.length - 1)).trim()} )` };
      answer = { type: "text", values: [[w.word]] };
    }
    const id = newId();
    await db.insert(questions).values({
      id,
      type,
      format: TYPE_MAP[type].format,
      category: "vocab",
      difficulty: 2,
      content,
      answer,
      explanation: { rationale: `${w.word}: ${w.meaning}`, vocab: [{ word: w.word, meaning: w.meaning }] },
      scope: opts.academyId ? "academy" : "private",
      academyId: opts.academyId,
      createdBy: opts.createdBy,
      status: "approved",
      source: "vocab",
      points: 1,
      hidden: true,
    });
    created.push({ id, type, passageId: null, points: 1 });
  }
  return created;
}

export async function listWithCount(where: ReturnType<typeof listsVisibleTo>) {
  return db.query.wordLists.findMany({ where, orderBy: (l, { desc }) => [desc(l.createdAt)], limit: 200 });
}

export async function getList(id: string, academyIds: string[]) {
  return db.query.wordLists.findFirst({ where: and(eq(wordLists.id, id), listsVisibleTo(academyIds)) });
}
