import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { answers, assignmentTargets, classes, submissions, user } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { fmtDate, relativeDue, toKstLocal } from "@/lib/dates";
import { CHOICE_MARKS, typeLabel } from "@/lib/question-types";
import { spOne } from "@/lib/search-params";
import { assignmentFor } from "@/server/access";
import { loadWorksheet } from "@/server/worksheet-data";
import { deleteAssignment, enterPaperAnswers, remindAssignment, setAssignmentStatus, updateAssignment } from "@/server/assignment-actions";
import { ActionButton } from "@/components/action-button";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/forms";
import { Alert, Badge, Card, CardHeader, Field, Input, LinkButton, PageHeader, ProgressBar, Stat, cn, pct } from "@/components/ui";
import { InlineMarkup } from "@/components/question/markup";

export async function generateMetadata({ params }: PageProps<"/t/assignments/[id]">): Promise<Metadata> {
  const { id } = await params;
  const ctx = await getTeacherContext();
  const a = await assignmentFor(ctx, id);
  return { title: a?.title ?? "숙제" };
}

type Sub = typeof submissions.$inferSelect;

export default async function AssignmentPage({ params, searchParams }: PageProps<"/t/assignments/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const ctx = await getTeacherContext();
  const a = await assignmentFor(ctx, id);
  if (!a) notFound();
  const sheet = await loadWorksheet(a.worksheetId);
  if (!sheet) notFound();
  const cls = a.classId ? await db.query.classes.findFirst({ where: eq(classes.id, a.classId) }) : null;

  const targets = await db
    .select({ id: user.id, name: user.name })
    .from(assignmentTargets)
    .innerJoin(user, eq(user.id, assignmentTargets.studentId))
    .where(eq(assignmentTargets.assignmentId, a.id))
    .orderBy(asc(user.name));
  const subs = await db.select().from(submissions).where(eq(submissions.assignmentId, a.id)).orderBy(asc(submissions.attemptNo));

  const byStudent = new Map<string, Sub[]>();
  for (const s of subs) byStudent.set(s.studentId, [...(byStudent.get(s.studentId) ?? []), s]);
  const firstDone = (list: Sub[] = []) => list.find((s) => s.status !== "in_progress" && !s.retryOfId);
  const firstSubs = targets.map((t) => firstDone(byStudent.get(t.id))).filter((s): s is Sub => !!s);

  const ans = firstSubs.length ? await db.select().from(answers).where(inArray(answers.submissionId, firstSubs.map((s) => s.id))) : [];
  const stat = new Map<string, { n: number; correct: number; pending: number; dist: number[] }>();
  for (const x of ans) {
    const st = stat.get(x.questionId) ?? { n: 0, correct: 0, pending: 0, dist: [0, 0, 0, 0, 0, 0] };
    st.n++;
    if (x.isCorrect) st.correct++;
    if (x.isCorrect === null) st.pending++;
    const c = x.response?.choice;
    if (c && c >= 1 && c <= 5) st.dist[c]++;
    else st.dist[0]++;
    stat.set(x.questionId, st);
  }

  const graded = firstSubs.filter((s) => s.status === "graded");
  const avg = graded.length ? graded.reduce((t, s) => t + (s.score ?? 0) / (s.maxScore || 1), 0) / graded.length * 100 : null;
  const pendingAnswers = subs.filter((s) => s.status === "submitted").reduce((t, s) => t + s.pendingCount, 0);
  const lateCount = firstSubs.filter((s) => s.late).length;
  const closed = a.status === "closed";
  const due = relativeDue(a.dueAt);
  const paperStudent = spOne(sp, "paper");
  const paperTarget = paperStudent ? targets.find((t) => t.id === paperStudent) : null;

  return (
    <div>
      <PageHeader
        back={{ href: "/t/assignments", label: "숙제·채점" }}
        title={a.title}
        desc={
          <span className="flex flex-wrap items-center gap-2">
            {cls ? <Badge tone="blue">{cls.name}</Badge> : null}
            <Link href={`/t/worksheets/${a.worksheetId}`} className="hover:underline">
              {sheet.ws.questionCount}문항 · {sheet.ws.totalPoints}점
            </Link>
            <span>· {closed ? "마감됨" : a.dueAt ? `${fmtDate(a.dueAt, true)} 마감 (${due.label})` : "마감 없음"}</span>
            {a.timeLimitMin ? <span>· 제한 {a.timeLimitMin}분</span> : null}
            <span>· {a.mode === "online" ? "온라인" : a.mode === "paper" ? "종이" : "온라인+종이"}</span>
          </span>
        }
        action={
          <>
            <LinkButton href={`/print/worksheet/${a.worksheetId}?mode=test`} target="_blank" variant="outline">
              🖨️ 시험지
            </LinkButton>
            <LinkButton href={`/print/worksheet/${a.worksheetId}?mode=answer`} target="_blank" variant="outline">
              정답지
            </LinkButton>
            {pendingAnswers > 0 ? <LinkButton href={`/t/assignments/${a.id}/grade`}>✍️ 서술형 채점 {pendingAnswers}</LinkButton> : null}
          </>
        }
      />
      {sp.created ? <Alert tone="green" className="mb-6">숙제를 보냈어요! 학생들에게 앱 알림이 갔어요.</Alert> : null}

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="제출" value={`${firstSubs.length}/${targets.length}`} sub={targets.length ? pct((firstSubs.length / targets.length) * 100) : undefined} />
        <Stat label="평균 점수" value={pct(avg)} sub={`채점 완료 ${graded.length}명`} />
        <Stat label="채점 대기" value={pendingAnswers} sub="서술형 답안" tone={pendingAnswers ? "bad" : "default"} />
        <Stat label="지각 제출" value={lateCount} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="학생별 결과"
              desc="점수는 첫 제출 기준이에요. 이름을 누르면 답안을 볼 수 있어요."
              action={!closed ? <ActionButton action={remindAssignment.bind(null, a.id)} size="sm">🔔 미제출 알림</ActionButton> : null}
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">이름</th>
                    <th className="px-3 py-2.5">상태</th>
                    <th className="px-3 py-2.5">점수</th>
                    <th className="px-3 py-2.5">제출</th>
                    <th className="px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {targets.map((t) => {
                    const list = byStudent.get(t.id) ?? [];
                    const first = firstDone(list);
                    const inProgress = list.find((s) => s.status === "in_progress");
                    const retries = list.filter((s) => s.retryOfId && s.status !== "in_progress").length;
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-2.5 font-semibold text-slate-900">
                          {first ? (
                            <Link href={`/t/submissions/${first.id}`} className="hover:text-brand-700">
                              {t.name}
                            </Link>
                          ) : (
                            t.name
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          {first ? (
                            first.status === "graded" ? (
                              <Badge tone="green">채점 완료</Badge>
                            ) : (
                              <Badge tone="violet">채점 대기</Badge>
                            )
                          ) : inProgress ? (
                            <Badge tone="blue">푸는 중</Badge>
                          ) : (
                            <Badge tone="gray">미제출</Badge>
                          )}
                          {first?.late ? <Badge tone="amber" className="ml-1">지각</Badge> : null}
                          {first?.mode === "paper" || first?.mode === "teacher" ? <Badge className="ml-1">종이</Badge> : null}
                        </td>
                        <td className="px-3 py-2.5 tabular-nums">
                          {first ? (
                            <>
                              <b>{first.score ?? 0}</b>
                              <span className="text-slate-400">/{first.maxScore}</span>
                              {retries ? <span className="ml-1 text-xs text-slate-500">(재도전 {retries})</span> : null}
                            </>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-slate-500">{first?.submittedAt ? fmtDate(first.submittedAt, true) : "-"}</td>
                        <td className="px-3 py-2.5 text-right">
                          {!first ? (
                            <Link href={`/t/assignments/${a.id}?paper=${t.id}#paper`} className="text-xs font-semibold text-slate-500 hover:text-brand-700">
                              종이 답 입력
                            </Link>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <CardHeader title="문항 분석" desc="정답률이 낮은 문항은 수업에서 다시 다뤄 보세요. 선택 분포의 초록색이 정답이에요." />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">번호</th>
                    <th className="px-3 py-2.5">유형</th>
                    <th className="w-40 px-3 py-2.5">정답률</th>
                    <th className="px-3 py-2.5">선택 분포</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sheet.items.map((it, i) => {
                    const st = stat.get(it.q.id);
                    const rate = st && st.n - st.pending > 0 ? (st.correct / (st.n - st.pending)) * 100 : null;
                    const correctChoice = it.q.answer?.type === "choice" ? it.q.answer.value : null;
                    return (
                      <tr key={it.itemId}>
                        <td className="px-5 py-2.5 font-semibold tabular-nums">{i + 1}</td>
                        <td className="max-w-[220px] px-3 py-2.5">
                          <div className="font-medium text-slate-800">{typeLabel(it.q.type)}</div>
                          <div className="truncate text-xs text-slate-400">
                            <InlineMarkup text={it.q.content.instruction} />
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          {rate === null ? (
                            <span className="text-slate-400">{st?.pending ? "채점 대기" : "-"}</span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <ProgressBar value={rate} className="w-20" tone={rate >= 70 ? "green" : rate >= 40 ? "amber" : "red"} />
                              <span className="tabular-nums text-xs font-semibold">{Math.round(rate)}%</span>
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          {correctChoice && st ? (
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <span
                                  key={n}
                                  className={cn(
                                    "inline-flex min-w-9 items-center justify-center gap-0.5 rounded px-1 py-0.5 text-xs tabular-nums",
                                    n === correctChoice ? "bg-emerald-100 font-bold text-emerald-800" : st.dist[n] ? "bg-red-50 text-red-700" : "bg-slate-50 text-slate-400",
                                  )}
                                >
                                  {CHOICE_MARKS[n - 1]}
                                  {st.dist[n]}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">{it.q.format === "mcq" ? "-" : "주관식"}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {paperTarget ? (
            <Card id="paper">
              <CardHeader title={`${paperTarget.name} — 종이 답안 입력`} desc="학생이 종이에 쓴 답을 입력하면 바로 채점돼요. 서술형은 채점 대기로 들어가요." />
              <ActionForm action={enterPaperAnswers} className="p-5">
                <input type="hidden" name="assignmentId" value={a.id} />
                <input type="hidden" name="studentId" value={paperTarget.id} />
                <ol className="space-y-2">
                  {sheet.items.map((it, i) => (
                    <li key={it.itemId} className="flex flex-wrap items-center gap-3 border-b border-slate-100 pb-2">
                      <span className="w-8 font-semibold tabular-nums">{i + 1}</span>
                      {it.q.format === "mcq" ? (
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <label key={n} className="cursor-pointer">
                              <input type="radio" name={`c_${it.q.id}`} value={n} className="peer sr-only" />
                              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-sm peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white">
                                {n}
                              </span>
                            </label>
                          ))}
                        </div>
                      ) : it.q.answer?.type === "text" ? (
                        <div className="flex flex-1 flex-wrap gap-2">
                          {it.q.answer.values.map((_, j) => (
                            <Input key={j} name={`t_${it.q.id}_${j}`} placeholder={it.q.content.blankLabels?.[j] ?? `답 ${j + 1}`} className="h-8 w-40" />
                          ))}
                        </div>
                      ) : (
                        <Input name={`e_${it.q.id}`} placeholder="서술형 답" className="h-8 flex-1" />
                      )}
                    </li>
                  ))}
                </ol>
                <div className="mt-4 flex justify-end">
                  <SubmitButton>채점하기</SubmitButton>
                </div>
              </ActionForm>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="text-[15px] font-bold text-slate-900">숙제 설정</h2>
            <ActionForm action={updateAssignment} className="mt-3 space-y-3">
              <input type="hidden" name="id" value={a.id} />
              <Field label="이름">
                <Input name="title" defaultValue={a.title} maxLength={80} />
              </Field>
              <Field label="마감일">
                <Input type="datetime-local" name="dueAt" defaultValue={a.dueAt ? toKstLocal(a.dueAt) : ""} />
              </Field>
              <Field label="제한 시간 (분)">
                <Input type="number" name="timeLimitMin" min={1} max={300} defaultValue={a.timeLimitMin ?? ""} />
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="allowRetry" defaultChecked={a.allowRetry} className="accent-brand-600" /> 틀린 문제 다시 풀기 허용
              </label>
              <SubmitButton variant="outline" className="w-full">
                저장
              </SubmitButton>
            </ActionForm>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
              <form action={setAssignmentStatus.bind(null, a.id, closed ? "active" : "closed")}>
                <button className="text-sm font-semibold text-slate-600 hover:text-brand-700">{closed ? "다시 열기" : "지금 마감하기"}</button>
              </form>
              <form action={deleteAssignment.bind(null, a.id)}>
                <ConfirmButton message="숙제와 학생들의 제출 기록이 모두 지워져요. 삭제할까요?" className="text-sm font-semibold text-slate-400 hover:text-red-600">
                  삭제
                </ConfirmButton>
              </form>
            </div>
          </Card>
          <Card className="p-5 text-sm text-slate-600">
            <h2 className="mb-2 text-[15px] font-bold text-slate-900">오답 클리닉</h2>
            <p>틀린 문제와 같은 유형의 쌍둥이 문제를 학생별로 자동으로 만들어 보낼 수 있어요.</p>
            <LinkButton href={`/t/clinic?assignment=${a.id}`} variant="soft" className="mt-3 w-full">
              🩺 클리닉 만들기
            </LinkButton>
          </Card>
        </div>
      </div>
    </div>
  );
}
