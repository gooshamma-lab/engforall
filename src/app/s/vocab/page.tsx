import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { wordLists, words } from "@/db/schema";
import { getStudentContext } from "@/lib/session";
import { listsVisibleTo } from "@/server/vocab";
import { Badge, Card, EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "단어장" };

export default async function StudentVocabPage() {
  const ctx = await getStudentContext();
  const lists = await db
    .select({ l: wordLists, n: sql<number>`(select count(*)::int from ${words} where ${words.listId} = ${outer(wordLists.id)})` })
    .from(wordLists)
    .where(listsVisibleTo(ctx.academies.map((a) => a.id)))
    .orderBy(sql`${wordLists.scope} = 'public'`, sql`${wordLists.createdAt} desc`)
    .limit(200);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href="/s/practice" className="text-sm font-semibold text-slate-500 hover:text-slate-800">
          ← 자습
        </Link>
        <h1 className="mt-1 text-xl font-bold text-slate-900 md:text-2xl">단어장</h1>
        <p className="mt-1 text-sm text-slate-500">카드로 외우고, 단어 시험으로 확인해요.</p>
      </div>
      <Card>
        {lists.length === 0 ? (
          <EmptyState icon="🔤" title="아직 단어장이 없어요" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {lists.map(({ l, n }) => (
              <li key={l.id}>
                <Link href={`/s/vocab/${l.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50">
                  <span className="min-w-0 flex-1 truncate font-semibold text-slate-900">{l.title}</span>
                  {l.scope !== "public" ? <Badge tone="green">우리 학원</Badge> : l.grade ? <Badge tone="blue">{l.grade}</Badge> : null}
                  <span className="text-sm tabular-nums text-slate-500">{n}단어</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
