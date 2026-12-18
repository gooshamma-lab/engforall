import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { assignments, classes } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { worksheetFor } from "@/server/access";
import { loadItems, groupItems, rangeLabel } from "@/server/worksheet-data";
import { archiveWorksheet, duplicateWorksheet, renameWorksheet, sortWorksheet } from "@/server/worksheet-actions";
import { Alert, Badge, Card, CardHeader, EmptyState, Input, LinkButton, buttonClass } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/forms";
import { QuestionCard } from "@/components/question/question-card";
import { PassageBlock } from "@/components/question/question-view";
import { ItemActions, SheetButton } from "./item-actions";
import { fmtDate } from "@/lib/dates";
import { TYPE_MAP } from "@/lib/question-types";

export const metadata: Metadata = { title: "시험지 편집" };

export default async function WorksheetPage({ params, searchParams }: PageProps<"/t/worksheets/[id]">) {
  const ctx = await getTeacherContext();
  const { id } = await params;
  const sp = await searchParams;
  const ws = await worksheetFor(ctx, id);
  if (!ws) notFound();
  const items = await loadItems(ws.id);
  const groups = groupItems(items);
  const assigned = await db
    .select({ a: assignments, className: classes.name })
    .from(assignments)
    .leftJoin(classes, eq(classes.id, assignments.classId))
    .where(eq(assignments.worksheetId, ws.id))
    .orderBy(desc(assignments.createdAt));

  const typeCount = new Map<string, number>();
  for (const it of items) typeCount.set(it.q.type, (typeCount.get(it.q.type) ?? 0) + 1);
  const avgDiff = items.length ? items.reduce((s, i) => s + i.q.difficulty, 0) / items.length : 0;
  const hasEssay = items.some((i) => i.q.format === "essay");

  return (
    <div className="pb-10">
      <Link href="/t/worksheets" className="mb-2 inline-block text-sm font-medium text-slate-500 hover:text-slate-800">
        ← 시험지
      </Link>
      {sp.created ? (
        <Alert tone="green" className="mb-4">
          시험지를 만들었어요. 문제를 확인하고 마음에 들지 않는 문제는 <b>🔄 교체</b>로 바꿔 보세요.
          {sp.short ? ` 조건에 맞는 문제가 ${sp.short}개 부족해서 그만큼 적게 들어갔어요.` : ""}
          {sp.missing ? ` 문제가 부족해서 ${sp.missing}번이 빠졌어요.` : ""}
        </Alert>
      ) : null}

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <ActionForm action={renameWorksheet} className="flex max-w-xl items-center gap-2">
            <input type="hidden" name="id" value={ws.id} />
            <Input name="title" defaultValue={ws.title} className="h-11 text-xl font-bold" aria-label="시험지 제목" />
            <SubmitButton variant="ghost" size="sm">
              저장
            </SubmitButton>
          </ActionForm>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span>
              {ws.questionCount}문항 · 총 {ws.totalPoints}점
            </span>
            <span>· 평균 난이도 {avgDiff.toFixed(1)}</span>
            {ws.kind === "mock" ? <Badge tone="navy">실전 모의고사</Badge> : null}
            {hasEssay ? <Badge tone="amber">서술형 포함</Badge> : null}
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {[...typeCount.entries()].map(([t, n]) => (
              <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                {TYPE_MAP[t]?.label ?? t} {n}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href={`/t/worksheets/${ws.id}/assign`} size="lg">
            📤 숙제로 내기
          </LinkButton>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <a href={`/print/worksheet/${ws.id}?mode=test`} target="_blank" className={buttonClass("outline", "sm")}>
          🖨 시험지 인쇄
        </a>
        <a href={`/print/worksheet/${ws.id}?mode=answer`} target="_blank" className={buttonClass("outline", "sm")}>
          빠른 정답표
        </a>
        <a href={`/print/worksheet/${ws.id}?mode=explanation`} target="_blank" className={buttonClass("outline", "sm")}>
          해설지
        </a>
        <Link href={`/t/bank?ws=${ws.id}`} className={buttonClass("soft", "sm")}>
          + 문제 추가
        </Link>
        <SheetButton action={sortWorksheet.bind(null, ws.id)} className={buttonClass("ghost", "sm")}>
          ↕ 시험 순서로 정렬
        </SheetButton>
        <SheetButton action={duplicateWorksheet.bind(null, ws.id)} className={buttonClass("ghost", "sm")}>
          복제
        </SheetButton>
        <SheetButton action={archiveWorksheet.bind(null, ws.id)} confirmText="시험지를 보관함으로 옮길까요? (이미 낸 숙제는 유지돼요)" className={buttonClass("ghost", "sm", "text-red-600")}>
          보관
        </SheetButton>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-3">
          {items.length === 0 ? (
            <Card>
              <EmptyState title="문제가 없어요" action={<LinkButton href={`/t/bank?ws=${ws.id}`}>문제은행에서 추가</LinkButton>} />
            </Card>
          ) : (
            groups.map((g, gi) =>
              g.shared ? (
                <div key={gi} className="rounded-xl border-2 border-dashed border-slate-200 p-3">
                  <div className="mb-2 text-sm font-bold text-slate-700">[{rangeLabel(g)}] 다음 글을 읽고, 물음에 답하시오.</div>
                  <details className="mb-3 rounded-lg bg-white p-3">
                    <summary className="cursor-pointer text-sm font-semibold text-brand-700">공통 지문 보기</summary>
                    <div className="mt-2">
                      <PassageBlock passage={g.passage} />
                    </div>
                  </details>
                  <div className="space-y-3">
                    {g.items.map((it) => (
                      <QuestionCard
                        key={it.itemId}
                        no={it.no}
                        q={it.q}
                        passage={g.passage}
                        showPassage={false}
                        actions={<ItemActions itemId={it.itemId} points={it.points} first={it.no === 1} last={it.no === items.length} />}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <QuestionCard
                  key={g.items[0].itemId}
                  no={g.items[0].no}
                  q={g.items[0].q}
                  passage={g.items[0].passage}
                  actions={<ItemActions itemId={g.items[0].itemId} points={g.items[0].points} first={g.items[0].no === 1} last={g.items[0].no === items.length} />}
                />
              ),
            )
          )}
        </div>
        <div className="space-y-4">
          <Card>
            <CardHeader title="이 시험지로 낸 숙제" />
            {assigned.length === 0 ? (
              <p className="px-5 py-4 text-sm text-slate-500">아직 없어요.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {assigned.map(({ a, className }) => (
                  <li key={a.id}>
                    <Link href={`/t/assignments/${a.id}`} className="block px-5 py-3 text-sm hover:bg-slate-50">
                      <div className="font-semibold text-slate-800">{className ?? "개별 학생"}</div>
                      <div className="text-xs text-slate-500">
                        {fmtDate(a.createdAt)} 배포 · 마감 {fmtDate(a.dueAt, true)}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
