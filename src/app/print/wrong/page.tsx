import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { academies, academyMembers, answers, questions, submissions, user } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { APP } from "@/lib/config";
import { fmtFullDate } from "@/lib/dates";
import { typeLabel } from "@/lib/question-types";
import { spOne } from "@/lib/search-params";
import { wrongQuestionIds } from "@/server/analytics";
import { loadQuestionsByIds } from "@/server/worksheet-data";
import { SheetHeader } from "@/components/print/print-parts";
import { PrintToolbar } from "@/components/print/toolbar";
import { InlineMarkup } from "@/components/question/markup";
import { ExplanationBlock, QuestionBody } from "@/components/question/question-view";
import { responseText } from "@/lib/grading";

export const metadata: Metadata = { title: "오답노트 인쇄" };

export default async function PrintWrong({ searchParams }: PageProps<"/print/wrong">) {
  const sp = await searchParams;
  const me = await requireUser();
  let studentId = me.id;
  let academyName = APP.fullName;
  let logoUrl: string | null = null;
  const asked = spOne(sp, "student");
  if (me.role === "teacher" || me.role === "admin") {
    if (!asked) notFound();
    // 선생님: 같은 학원 학생만
    const mine = await db
      .select({ academyId: academyMembers.academyId })
      .from(academyMembers)
      .where(and(eq(academyMembers.userId, me.id), inArray(academyMembers.role, ["owner", "teacher"])));
    const st = await db
      .select({ academyId: academyMembers.academyId })
      .from(academyMembers)
      .where(and(eq(academyMembers.userId, asked), eq(academyMembers.role, "student")));
    const shared = st.find((s) => mine.some((m) => m.academyId === s.academyId));
    if (!shared && me.role !== "admin") notFound();
    studentId = asked;
    if (shared) {
      const ac = await db.query.academies.findFirst({ where: eq(academies.id, shared.academyId) });
      academyName = ac?.name ?? academyName;
      logoUrl = ac?.logoUrl ?? null;
    }
  } else if (me.role === "student") {
    const m = await db
      .select({ a: academies })
      .from(academyMembers)
      .innerJoin(academies, eq(academies.id, academyMembers.academyId))
      .where(eq(academyMembers.userId, me.id))
      .limit(1);
    if (m[0]) {
      academyName = m[0].a.name;
      logoUrl = m[0].a.logoUrl;
    }
  } else notFound();

  const student = await db.query.user.findFirst({ where: eq(user.id, studentId), columns: { name: true } });
  const type = spOne(sp, "type");
  const assignmentId = spOne(sp, "assignment");
  let ids: string[];
  if (assignmentId) {
    const rows = await db
      .select({ qid: answers.questionId })
      .from(answers)
      .innerJoin(submissions, eq(submissions.id, answers.submissionId))
      .where(and(eq(submissions.assignmentId, assignmentId), eq(submissions.studentId, studentId), eq(answers.isCorrect, false)));
    ids = [...new Set(rows.map((r) => r.qid))];
  } else ids = await wrongQuestionIds(studentId, { limit: 60 });
  if (type && ids.length) {
    const t = await db.select({ id: questions.id }).from(questions).where(and(inArray(questions.id, ids), eq(questions.type, type)));
    const set = new Set(t.map((x) => x.id));
    ids = ids.filter((i) => set.has(i));
  }
  const qs = await loadQuestionsByIds(ids);
  // 학생이 마지막으로 쓴 오답
  const lastResp = ids.length
    ? await db
        .select({ qid: answers.questionId, response: answers.response, at: submissions.submittedAt })
        .from(answers)
        .innerJoin(submissions, eq(submissions.id, answers.submissionId))
        .where(and(eq(submissions.studentId, studentId), inArray(answers.questionId, ids), eq(answers.isCorrect, false)))
    : [];
  const myWrong = new Map<string, string>();
  for (const r of lastResp.sort((a, b) => (a.at?.getTime() ?? 0) - (b.at?.getTime() ?? 0))) myWrong.set(r.qid, responseText(r.response));

  return (
    <div className="print-bg min-h-screen bg-slate-200 pb-10">
      <PrintToolbar title={`${student?.name ?? ""} 오답노트`} back={me.role === "student" ? "/s/wrong" : `/t/students/${studentId}`} />
      <div className="pt-6 print:pt-0">
        <article className="sheet">
          <SheetHeader academyName={academyName} logoUrl={logoUrl} title={`${student?.name ?? ""} 오답노트`} subtitle={`틀린 문제 ${qs.length}개${type ? ` · ${typeLabel(type)}` : ""}`} date={fmtFullDate(new Date())} showNameFields={false} />
          {qs.length === 0 ? (
            <p className="py-10 text-center text-slate-500">틀린 문제가 없어요.</p>
          ) : (
            <div className="sheet-cols">
              {qs.map(({ q, p }, i) => (
                <div key={q.id} className="q-block">
                  <div className="mb-1 text-[8.5pt] font-semibold text-slate-500">{typeLabel(q.type)}</div>
                  <p className="mb-1.5 text-[10pt] font-semibold">
                    {i + 1}. <InlineMarkup text={q.content.instruction} />
                  </p>
                  <QuestionBody q={q} passage={p} />
                  <div className="mt-2 rounded border border-slate-300 bg-slate-50 px-3 py-2 text-[9pt]">
                    {myWrong.get(q.id) ? <div className="mb-1 text-red-700">내가 쓴 답: {myWrong.get(q.id)}</div> : null}
                    <ExplanationBlock q={q} passage={p} compact />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
