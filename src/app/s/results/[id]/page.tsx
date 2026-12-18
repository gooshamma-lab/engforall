import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { answers, assignments, submissions } from "@/db/schema";
import { getStudentContext } from "@/lib/session";
import { fmtDate } from "@/lib/dates";
import { MOCK_EXAM_SLOTS, MOCK_READING_MAX, gradeFromScore100 } from "@/lib/question-types";
import { groupItems, loadWorksheet } from "@/server/worksheet-data";
import { practiceTwins, retryWrong } from "@/server/student-actions";
import { SubmitButton } from "@/components/forms";
import { Alert, Badge, Card, LinkButton, cn } from "@/components/ui";
import { ReviewItem } from "@/components/question/review-item";
import { ReportButton } from "@/components/question/report-button";
import { PassageBlock } from "@/components/question/question-view";
import { WordLookup } from "@/components/question/word-lookup";

export const metadata: Metadata = { title: "결과" };

export default async function ResultPage({ params, searchParams }: PageProps<"/s/results/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const ctx = await getStudentContext();
  const sub = await db.query.submissions.findFirst({ where: eq(submissions.id, id) });
  if (!sub || sub.studentId !== ctx.user.id) notFound();
  if (sub.status === "in_progress")
    return (
      <Card className="mx-auto max-w-md p-6 text-center">
        <p className="font-semibold">아직 제출하지 않았어요.</p>
        <LinkButton href={`/solve/${sub.id}`} className="mt-4">
          이어서 풀기
        </LinkButton>
      </Card>
    );
  const sheet = await loadWorksheet(sub.worksheetId);
  if (!sheet) notFound();
  const asg = sub.assignmentId ? await db.query.assignments.findFirst({ where: eq(assignments.id, sub.assignmentId) }) : null;
  const rows = await db.select().from(answers).where(eq(answers.submissionId, sub.id));
  const byQ = new Map(rows.map((r) => [r.questionId, r]));
  const items = sub.retryOfId ? sheet.items.filter((i) => byQ.has(i.q.id)) : sheet.items;
  const groups = groupItems(items);
  const mock = sheet.ws.kind === "mock" && !sub.retryOfId;
  const noOf = (i: number) => (mock ? (MOCK_EXAM_SLOTS[i]?.no ?? i + 1) : i + 1);

  const wrong = rows.filter((r) => r.isCorrect === false).length;
  const pct = sub.maxScore ? Math.round(((sub.score ?? 0) / sub.maxScore) * 100) : 0;
  const canRetry = !sub.retryOfId && wrong > 0 && (!asg || asg.allowRetry);
  const retryDone = canRetry
    ? await db.query.submissions.findFirst({ where: and(eq(submissions.retryOfId, sub.id), eq(submissions.status, "graded")) })
    : null;
  const mockGrade = mock && sheet.ws.totalPoints === MOCK_READING_MAX ? gradeFromScore100(((sub.score ?? 0) / MOCK_READING_MAX) * 100) : null;

  // 단어 뜻: 지문·문제 어휘 목록
  const vocab: Record<string, string> = {};
  for (const it of items) {
    for (const v of [...(it.passage?.vocab ?? []), ...(it.q.explanation?.vocab ?? []), ...(it.q.content.footnotes ?? [])]) vocab[v.word.toLowerCase()] = v.meaning;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href={asg ? "/s/assignments" : "/s"} className="inline-block text-sm font-medium text-slate-500">
        ← {asg ? "숙제" : "홈"}
      </Link>
      <Card className="overflow-hidden">
        <div className="bg-navy p-6 text-white">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
            {sub.retryOfId ? <Badge tone="gray">틀린 문제 다시 풀기</Badge> : null}
            {sub.late ? <Badge tone="amber">지각 제출</Badge> : null}
            <span>{fmtDate(sub.submittedAt, true)} 제출</span>
          </div>
          <h1 className="mt-1 text-lg font-bold">{asg?.title ?? sheet.ws.title}</h1>
          <div className="mt-4 flex flex-wrap items-end gap-6">
            <div>
              <div className="text-xs text-slate-300">점수</div>
              <div className="text-4xl font-bold tabular-nums">
                {sub.score ?? 0}
                <span className="text-xl text-slate-400">/{sub.maxScore}</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-300">정답</div>
              <div className="text-2xl font-bold tabular-nums">
                {sub.correctCount}/{sub.totalCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-300">정답률</div>
              <div className="text-2xl font-bold tabular-nums">{pct}%</div>
            </div>
            {mockGrade ? (
              <div>
                <div className="text-xs text-slate-300">예상 등급 (독해 기준)</div>
                <div className="text-2xl font-bold text-amber-300">{mockGrade}등급</div>
              </div>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 p-4">
          {canRetry && !retryDone ? (
            <form action={retryWrong.bind(null, sub.id)}>
              <SubmitButton>🔁 틀린 {wrong}문제 다시 풀기</SubmitButton>
            </form>
          ) : null}
          {retryDone ? (
            <LinkButton href={`/s/results/${retryDone.id}`} variant="outline">
              다시 풀기 결과 ({retryDone.correctCount}/{retryDone.totalCount})
            </LinkButton>
          ) : null}
          {wrong > 0 && ctx.selfStudyAllowed ? (
            <form action={practiceTwins.bind(null, sub.id)}>
              <SubmitButton variant="soft">👯 쌍둥이 문제 풀기</SubmitButton>
            </form>
          ) : null}
          {sub.retryOfId ? (
            <LinkButton href={`/s/results/${sub.retryOfId}`} variant="outline">
              처음 결과 보기
            </LinkButton>
          ) : null}
        </div>
      </Card>

      {sp.twins === "none" ? <Alert tone="amber">같은 유형의 새 문제가 아직 없어요. 오답노트에서 다시 풀어 보세요.</Alert> : null}
      {sub.pendingCount > 0 ? (
        <Alert>
          서술형 {sub.pendingCount}문제는 {asg ? "AI가 1차로 채점하고 선생님이 확정해요. 확정되면 알림을 보내 드릴게요." : "AI가 채점하고 있어요. 잠시 후 새로고침해 보세요."}
        </Alert>
      ) : null}

      {/* 답안 요약 */}
      <Card className="p-4">
        <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
          {items.map((it, i) => {
            const a = byQ.get(it.q.id);
            return (
              <a
                key={it.itemId}
                href={`#q-${it.q.id}`}
                className={cn(
                  "flex h-10 flex-col items-center justify-center rounded-lg text-xs font-bold tabular-nums",
                  a?.isCorrect === true ? "bg-emerald-50 text-emerald-700" : a?.isCorrect === false ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-700",
                )}
              >
                {noOf(i)}
                <span className="text-[10px] font-semibold">{a?.isCorrect === true ? "○" : a?.isCorrect === false ? "✕" : "?"}</span>
              </a>
            );
          })}
        </div>
      </Card>

      <WordLookup vocab={vocab}>
        <div className="space-y-6">
          {groups.map((g, gi) => (
            <Card key={gi} className="p-5 md:p-6">
              {g.shared ? (
                <div className="mb-6 rounded-lg bg-slate-50 p-4">
                  <PassageBlock passage={g.passage} />
                </div>
              ) : null}
              <div className="space-y-8">
                {g.items.map((it) => (
                  <div key={it.itemId}>
                    <ReviewItem
                      no={noOf(it.no - 1)}
                      q={it.q}
                      passage={it.passage}
                      showPassage={!g.shared}
                      a={byQ.get(it.q.id) ?? { response: null, isCorrect: false, score: 0, maxScore: it.points }}
                    />
                    <ReportButton questionId={it.q.id} className="mt-2 block text-right" />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </WordLookup>
    </div>
  );
}
