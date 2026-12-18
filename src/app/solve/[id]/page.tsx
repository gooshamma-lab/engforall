import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { answers, assignments, submissions } from "@/db/schema";
import { getStudentContext } from "@/lib/session";
import { MOCK_EXAM_SLOTS, MOCK_THREE_POINT_NOS, TYPE_MAP } from "@/lib/question-types";
import { loadWorksheet } from "@/server/worksheet-data";
import type { AnswerResponse } from "@/lib/types";
import { Solver, type SolveItem } from "./solver";

export const metadata: Metadata = { title: "문제 풀기" };

export default async function SolvePage({ params }: PageProps<"/solve/[id]">) {
  const { id } = await params;
  const ctx = await getStudentContext();
  const sub = await db.query.submissions.findFirst({ where: eq(submissions.id, id) });
  if (!sub || sub.studentId !== ctx.user.id) notFound();
  if (sub.status !== "in_progress") redirect(`/s/results/${sub.id}`);

  const sheet = await loadWorksheet(sub.worksheetId);
  if (!sheet) notFound();
  const asg = sub.assignmentId ? await db.query.assignments.findFirst({ where: eq(assignments.id, sub.assignmentId) }) : null;
  const saved = await db.select().from(answers).where(eq(answers.submissionId, sub.id));
  const only = sub.retryOfId ? new Set(saved.map((a) => a.questionId)) : null;
  const items = only ? sheet.items.filter((i) => only.has(i.q.id)) : sheet.items;

  // 같은 지문을 쓰는 문항 수 (공유 지문 표시용)
  const passageUse = new Map<string, number>();
  for (const it of items) if (it.q.passageId && !it.q.content.passage) passageUse.set(it.q.passageId, (passageUse.get(it.q.passageId) ?? 0) + 1);

  const mock = sheet.ws.kind === "mock" && !only;
  // 정답·해설은 절대 클라이언트로 보내지 않는다
  const solveItems: SolveItem[] = items.map((it, i) => {
    const no = mock ? (MOCK_EXAM_SLOTS[i]?.no ?? i + 1) : i + 1;
    const shared = !!it.q.passageId && !it.q.content.passage && (passageUse.get(it.q.passageId) ?? 0) > 1;
    return {
      no,
      qid: it.q.id,
      type: it.q.type,
      typeLabel: TYPE_MAP[it.q.type]?.label ?? it.q.type,
      format: it.q.format as SolveItem["format"],
      content: it.q.content,
      passage: it.passage ? { id: it.passage.id, body: it.passage.body, parts: it.passage.parts } : null,
      sharedPassage: shared,
      points: it.points,
      threePoint: mock && MOCK_THREE_POINT_NOS.has(no),
      blanks: it.q.answer?.type === "text" ? it.q.answer.values.length : 0,
    };
  });

  const initial: Record<string, AnswerResponse> = {};
  for (const a of saved) if (a.response) initial[a.questionId] = a.response;

  return (
    <Solver
      submissionId={sub.id}
      title={asg?.title ?? sheet.ws.title}
      subtitle={sub.retryOfId ? "틀린 문제 다시 풀기" : mock ? "실전 모의고사" : asg ? "숙제" : "자습"}
      items={solveItems}
      initial={initial}
      deadlineAt={sub.deadlineAt?.toISOString() ?? null}
      mode={sub.mode === "paper" ? "paper" : "online"}
      exitHref={asg ? `/s/assignments/${asg.id}` : "/s"}
    />
  );
}
