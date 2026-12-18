"use server";

import { redirect } from "next/navigation";
import { and, eq, inArray, isNull, ne, notInArray, or } from "drizzle-orm";
import { db } from "@/db";
import { answers, assignmentTargets, assignments, questions, submissions, worksheetItems, worksheets } from "@/db/schema";
import { getTeacherContext, type TeacherContext } from "@/lib/session";
import { newId } from "@/lib/ids";
import { fmtDate, parseKstLocal } from "@/lib/dates";
import type { ActionState } from "@/components/forms";
import { shuffle, solvedQuestionIdsForStudent, sortLikeExam, visibleTo } from "./bank";
import { assignmentFor, studentFor } from "./access";
import { wrongQuestionIds } from "./analytics";
import { notify } from "./notify";

type Wrong = { id: string; type: string; difficulty: number; passageId: string | null };

async function pickTwins(ctx: TeacherContext, studentId: string, wrongs: Wrong[], perWrong: number) {
  const solved = await solvedQuestionIdsForStudent(studentId);
  const exclude = new Set([...solved, ...wrongs.map((w) => w.id)]);
  const picked: { id: string; type: string; passageId: string | null; points: number }[] = [];
  for (const w of wrongs) {
    const pool = await db
      .select({ id: questions.id, type: questions.type, passageId: questions.passageId, points: questions.points, difficulty: questions.difficulty })
      .from(questions)
      .where(
        and(
          visibleTo(ctx.academy.id),
          eq(questions.type, w.type),
          exclude.size ? notInArray(questions.id, [...exclude]) : undefined,
          w.passageId ? or(isNull(questions.passageId), ne(questions.passageId, w.passageId)) : undefined,
        ),
      )
      .limit(40);
    const ranked = shuffle(pool).sort((a, b) => Math.abs(a.difficulty - w.difficulty) - Math.abs(b.difficulty - w.difficulty));
    for (const q of ranked.slice(0, perWrong)) {
      picked.push(q);
      exclude.add(q.id);
    }
  }
  return { picked: sortLikeExam(picked), noTwin: wrongs.length * perWrong - picked.length };
}

export async function createClinic(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getTeacherContext();
  const assignmentId = String(fd.get("assignmentId") ?? "");
  const src = assignmentId ? await assignmentFor(ctx, assignmentId) : null;
  const studentIds = fd.getAll("studentId").map(String);
  if (!studentIds.length) return { error: "클리닉을 보낼 학생을 골라 주세요." };
  const perWrong = Math.max(1, Math.min(3, Number(fd.get("perWrong") ?? 1)));
  const includeOriginal = fd.get("includeOriginal") === "on";
  const dueAt = parseKstLocal(String(fd.get("dueAt") ?? ""));

  let sent = 0;
  let skipped = 0;
  for (const sid of studentIds) {
    const st = await studentFor(ctx, sid);
    if (!st) continue;
    let wrongIds: string[];
    if (src) {
      const rows = await db
        .select({ qid: answers.questionId })
        .from(answers)
        .innerJoin(submissions, eq(submissions.id, answers.submissionId))
        .where(and(eq(submissions.assignmentId, src.id), eq(submissions.studentId, st.id), isNull(submissions.retryOfId), eq(answers.isCorrect, false)));
      wrongIds = [...new Set(rows.map((r) => r.qid))];
    } else wrongIds = (await wrongQuestionIds(st.id, { limit: 15 })).slice(0, 15);
    if (!wrongIds.length) {
      skipped++;
      continue;
    }
    const wrongs = await db
      .select({ id: questions.id, type: questions.type, difficulty: questions.difficulty, passageId: questions.passageId, points: questions.points })
      .from(questions)
      .where(inArray(questions.id, wrongIds));
    const { picked } = await pickTwins(ctx, st.id, wrongs, perWrong);
    const all = includeOriginal ? [...sortLikeExam(wrongs), ...picked] : picked;
    if (!all.length) {
      skipped++;
      continue;
    }
    const title = `${src ? src.title : "최근 오답"} 클리닉 · ${st.name}`;
    const wid = newId();
    await db.insert(worksheets).values({
      id: wid,
      academyId: ctx.academy.id,
      createdBy: ctx.user.id,
      title,
      kind: "clinic",
      questionCount: all.length,
      totalPoints: all.reduce((t, q) => t + q.points, 0),
      settings: { subtitle: `틀린 문제 ${wrongs.length}개 · 쌍둥이 문제 ${picked.length}개` },
    });
    await db.insert(worksheetItems).values(all.map((q, i) => ({ id: newId(), worksheetId: wid, questionId: q.id, order: i, points: q.points })));
    const aid = newId();
    await db.insert(assignments).values({
      id: aid,
      academyId: ctx.academy.id,
      worksheetId: wid,
      classId: src?.classId ?? null,
      title,
      kind: "clinic",
      createdBy: ctx.user.id,
      dueAt,
      allowRetry: true,
      mode: "both",
    });
    await db.insert(assignmentTargets).values({ assignmentId: aid, studentId: st.id });
    await notify([st.id], {
      type: "assignment",
      title: `오답 클리닉: ${src?.title ?? "최근 오답"}`,
      body: `틀린 유형을 다시 연습해요 · ${all.length}문항${dueAt ? ` · ${fmtDate(dueAt, true)}까지` : ""}`,
      link: `/s/assignments/${aid}`,
    });
    sent++;
  }
  if (!sent) return { error: skipped ? "고른 학생에게 틀린 문제가 없어요." : "클리닉을 만들지 못했어요." };
  redirect(`/t/assignments?created=${sent}`);
}
