import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { classes } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { APP } from "@/lib/config";
import { fmtFullDate } from "@/lib/dates";
import { MOCK_EXAM_SLOTS, MOCK_THREE_POINT_NOS } from "@/lib/question-types";
import { spOne } from "@/lib/search-params";
import { groupItems, loadItems } from "@/server/worksheet-data";
import { worksheetAccess } from "@/server/print-access";
import { AnswerGrid, ExplanationPrint, GroupPrint, SheetHeader, type PrintGroup } from "@/components/print/print-parts";
import { PrintToolbar } from "@/components/print/toolbar";

export const metadata: Metadata = { title: "인쇄" };

export default async function PrintWorksheet({ params, searchParams }: PageProps<"/print/worksheet/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser();
  const acc = await worksheetAccess(user, id);
  if (!acc) notFound();
  const { ws, academy } = acc;
  let mode = spOne(sp, "mode") ?? "test";
  if (!acc.answers) mode = "test";
  const classId = spOne(sp, "class");
  const cls = classId ? await db.query.classes.findFirst({ where: eq(classes.id, classId) }) : null;
  const className = cls && cls.academyId === ws.academyId ? cls.name : undefined;

  const items = await loadItems(ws.id);
  const mock = ws.kind === "mock";
  const raw = groupItems(items);
  const groups: PrintGroup[] = raw.map((g) => ({
    passage: g.passage,
    shared: g.shared,
    items: g.items.map((it) => {
      const no = mock ? (MOCK_EXAM_SLOTS[it.no - 1]?.no ?? it.no) : it.no;
      return { no, q: it.q, passage: it.passage, points: it.points, threePoint: mock && MOCK_THREE_POINT_NOS.has(no) };
    }),
  }));
  const flat = groups.flatMap((g) => g.items);
  const academyName = academy?.name ?? APP.fullName;
  const date = fmtFullDate(new Date());
  const tabs = acc.answers
    ? [
        { href: `/print/worksheet/${ws.id}?mode=test${classId ? `&class=${classId}` : ""}`, label: "시험지", active: mode === "test" },
        { href: `/print/worksheet/${ws.id}?mode=answer${classId ? `&class=${classId}` : ""}`, label: "빠른 정답", active: mode === "answer" },
        { href: `/print/worksheet/${ws.id}?mode=explanation${classId ? `&class=${classId}` : ""}`, label: "해설지", active: mode === "explanation" },
      ]
    : undefined;

  return (
    <div className="print-bg min-h-screen bg-slate-200 pb-10">
      <PrintToolbar title={ws.title} tabs={tabs} back={user.role === "student" ? "/s" : `/t/worksheets/${ws.id}`} />
      <div className="pt-6 print:pt-0">
        <article className="sheet">
          {mode === "test" ? (
            <>
              <SheetHeader
                academyName={academyName}
                logoUrl={academy?.logoUrl}
                title={ws.title}
                subtitle={mock ? "영어 영역 (독해)" : ws.settings?.subtitle}
                className={className}
                date={date}
                totalPoints={ws.totalPoints}
                questionCount={ws.questionCount}
              />
              <div className="sheet-cols">
                {groups.map((g, i) => (
                  <GroupPrint key={i} g={g} />
                ))}
              </div>
              <p className="mt-6 text-center text-[8.5pt] text-slate-400">* 확인 사항: 답안지에 답을 정확히 표시했는지 확인하시오.</p>
            </>
          ) : mode === "answer" ? (
            <>
              <SheetHeader academyName={academyName} logoUrl={academy?.logoUrl} title={`${ws.title} — 빠른 정답`} date={date} showNameFields={false} />
              <AnswerGrid items={flat} />
            </>
          ) : (
            <>
              <SheetHeader academyName={academyName} logoUrl={academy?.logoUrl} title={`${ws.title} — 정답 및 해설`} date={date} showNameFields={false} />
              <AnswerGrid items={flat} />
              <div className="my-6 border-t border-slate-300" />
              <ExplanationPrint items={flat} />
            </>
          )}
        </article>
      </div>
    </div>
  );
}
