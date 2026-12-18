import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { outer } from "@/db/sql";
import { db } from "@/db";
import { assignments, worksheets } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { fmtDate } from "@/lib/dates";
import { spOne } from "@/lib/search-params";
import { Alert, Badge, Card, EmptyState, LinkButton, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "시험지" };

const KIND: Record<string, string> = { normal: "일반", mock: "실전 모의고사", clinic: "오답 클리닉", vocab: "단어 시험", practice: "연습" };

export default async function WorksheetsPage({ searchParams }: PageProps<"/t/worksheets">) {
  const ctx = await getTeacherContext();
  const sp = await searchParams;
  const assignTo = spOne(sp, "assign");
  const rows = await db
    .select({
      ws: worksheets,
      assigned: sql<number>`(select count(*)::int from ${assignments} where ${assignments.worksheetId} = ${outer(worksheets.id)})`,
    })
    .from(worksheets)
    .where(and(eq(worksheets.academyId, ctx.academy.id), eq(worksheets.archived, false), sql`${worksheets.kind} <> 'practice'`))
    .orderBy(desc(worksheets.createdAt))
    .limit(200);

  return (
    <div>
      <PageHeader
        title="시험지"
        desc="만든 시험지를 인쇄하거나 반에 숙제로 낼 수 있어요."
        action={
          <>
            <LinkButton href="/t/bank" variant="outline">
              📚 문제은행에서 고르기
            </LinkButton>
            <LinkButton href="/t/worksheets/new">🧩 새 시험지</LinkButton>
          </>
        }
      />
      {assignTo ? (
        <Alert className="mb-4">숙제로 낼 시험지를 골라 주세요. 원하는 시험지가 없으면 [새 시험지]로 먼저 만들어요.</Alert>
      ) : null}
      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon="📝"
            title="아직 만든 시험지가 없어요"
            desc="조건만 고르면 자동으로 시험지가 만들어져요."
            action={<LinkButton href="/t/worksheets/new">첫 시험지 만들기</LinkButton>}
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map(({ ws, assigned }) => (
              <li key={ws.id}>
                <Link
                  href={assignTo ? `/t/worksheets/${ws.id}/assign?class=${assignTo}` : `/t/worksheets/${ws.id}`}
                  className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold text-slate-900">{ws.title}</span>
                      {ws.kind !== "normal" ? <Badge tone={ws.kind === "mock" ? "navy" : ws.kind === "clinic" ? "amber" : "violet"}>{KIND[ws.kind]}</Badge> : null}
                    </div>
                    <div className="mt-0.5 text-sm text-slate-500">
                      {ws.questionCount}문항 · {ws.totalPoints}점 · {fmtDate(ws.createdAt)}
                    </div>
                  </div>
                  {assigned > 0 ? <Badge tone="green">숙제 {assigned}회</Badge> : <Badge>미배포</Badge>}
                  <span className="text-slate-300">›</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
