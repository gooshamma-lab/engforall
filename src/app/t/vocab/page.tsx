import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { wordLists, words } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { GRADES } from "@/lib/types";
import { listsVisibleTo } from "@/server/vocab";
import { createWordList } from "@/server/vocab-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, CardHeader, EmptyState, Input, PageHeader, Select, Textarea } from "@/components/ui";

export const metadata: Metadata = { title: "단어장" };

export default async function VocabPage() {
  const ctx = await getTeacherContext();
  const lists = await db
    .select({ l: wordLists, n: sql<number>`(select count(*)::int from ${words} where ${words.listId} = ${outer(wordLists.id)})` })
    .from(wordLists)
    .where(listsVisibleTo([ctx.academy.id]))
    .orderBy(sql`${wordLists.scope} = 'public'`, sql`${wordLists.createdAt} desc`)
    .limit(200);
  return (
    <div>
      <PageHeader title="단어장" desc="교과서 본문 단어장은 기본으로 들어 있어요. 우리 학원 단어장을 만들고 단어 시험지를 바로 만들 수 있어요." />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader title={`단어장 ${lists.length}개`} />
          {lists.length === 0 ? (
            <EmptyState icon="🔤" title="단어장이 없어요" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {lists.map(({ l, n }) => (
                <li key={l.id}>
                  <Link href={`/t/vocab/${l.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50">
                    <span className="min-w-0 flex-1 truncate font-semibold text-slate-900">{l.title}</span>
                    {l.grade ? <Badge tone="blue">{l.grade}</Badge> : null}
                    <Badge tone={l.scope === "public" ? "gray" : "green"}>{l.scope === "public" ? "공용" : "우리 학원"}</Badge>
                    <span className="w-14 text-right text-sm tabular-nums text-slate-500">{n}단어</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="h-fit p-5">
          <h2 className="text-[15px] font-bold text-slate-900">새 단어장</h2>
          <ActionForm action={createWordList} className="mt-3 space-y-3">
            <Input name="title" placeholder="예: 고1 3월 모의고사 어휘" required maxLength={60} />
            <Select name="grade" defaultValue="">
              <option value="">학년 (선택)</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
            <Textarea name="lines" rows={10} className="font-mono text-sm" placeholder={"한 줄에 하나씩 '단어 - 뜻'\nabandon - 버리다\nbenefit - 이익, 혜택\nfigure out - 알아내다"} />
            <p className="text-xs text-slate-500">엑셀에서 두 칸(단어, 뜻)을 복사해 붙여 넣어도 돼요.</p>
            <SubmitButton className="w-full">단어장 만들기</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
