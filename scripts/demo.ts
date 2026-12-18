/**
 * 데모 데이터: 학원 1곳, 선생님, 반 2개, 학생 8명, 시험지·숙제·제출 기록.
 *   pnpm db:seed && pnpm db:demo
 * 로그인 정보는 실행 후 콘솔에 출력된다. 다시 실행하면 데모 학원을 지우고 새로 만든다.
 * ⚠️ 운영 DB에서는 실행하지 마세요.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { and, eq, inArray, like } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import * as s from "../src/db/schema";
import { pgOptions } from "../src/db/connection";
import { gradeResponse } from "../src/lib/grading";
import type { AnswerResponse, QuestionAnswer } from "../src/lib/types";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");
if (process.env.NODE_ENV === "production" && !process.env.FORCE_DEMO) throw new Error("운영 환경에서는 실행하지 않아요 (FORCE_DEMO=1 로 강제)");
const client = postgres(url, pgOptions(url, 1));
const db = drizzle(client, { schema: s, casing: "snake_case" });

const PREFIX = "demo";
const TEACHER_EMAIL = "teacher@demo.enq";
const ADMIN_EMAIL = process.env.ADMIN_EMAILS?.split(",")[0]?.trim() || "admin@enq.local";
const PASSWORD = "demo1234!";
const STUDENT_PASSWORD = "1234";

let n = 0;
const id = (p: string) => `${p}${Date.now().toString(36)}${(n++).toString(36).padStart(3, "0")}`;
const daysAgo = (d: number, h = 18) => new Date(Date.now() - d * 864e5 - (Date.now() % 864e5) + h * 36e5 - 9 * 36e5);
const kst = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(d);

// 결정적 난수 (매번 같은 데모)
let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);

async function makeUser(opts: { email: string; name: string; role: string; username?: string; managed?: boolean; password: string; birthYear?: number }) {
  const existing = await db.query.user.findFirst({ where: eq(s.user.email, opts.email) });
  if (existing) await db.delete(s.user).where(eq(s.user.id, existing.id));
  const uid = id("u");
  await db.insert(s.user).values({
    id: uid,
    name: opts.name,
    email: opts.email,
    emailVerified: true,
    role: opts.role,
    username: opts.username ?? null,
    displayUsername: opts.username ?? null,
    managed: opts.managed ?? false,
    birthYear: opts.birthYear ?? null,
  });
  await db.insert(s.account).values({ id: id("a"), accountId: uid, providerId: "credential", userId: uid, password: await hashPassword(opts.password) });
  return uid;
}

async function main() {
  // 이전 데모 정리
  const old = await db.query.academies.findFirst({ where: eq(s.academies.studentPrefix, PREFIX) });
  if (old) {
    await db.delete(s.assignments).where(eq(s.assignments.academyId, old.id));
    await db.delete(s.worksheets).where(eq(s.worksheets.academyId, old.id));
    await db.delete(s.academies).where(eq(s.academies.id, old.id));
  }
  await db.delete(s.user).where(like(s.user.username, `${PREFIX}.%`));

  const admin = await makeUser({ email: ADMIN_EMAIL, name: "운영자", role: "admin", password: PASSWORD });
  const teacher = await makeUser({ email: TEACHER_EMAIL, name: "김지은", role: "teacher", password: PASSWORD });
  const academyId = id("ac");
  await db.insert(s.academies).values({ id: academyId, name: "엔큐 데모 영어학원", joinCode: "DEMO42", studentPrefix: PREFIX, ownerId: teacher });
  await db.insert(s.academyMembers).values([
    { id: id("m"), academyId, userId: teacher, role: "owner" },
    { id: id("m"), academyId, userId: admin, role: "teacher" },
  ]);

  const classA = id("c");
  const classB = id("c");
  await db.insert(s.classes).values([
    { id: classA, academyId, name: "고1 화목 A반", grade: "고1", joinCode: "HIGH1A", createdBy: teacher },
    { id: classB, academyId, name: "중2 월수금반", grade: "중2", joinCode: "MID2MW", createdBy: teacher },
  ]);
  await db.insert(s.classTeachers).values([
    { classId: classA, userId: teacher },
    { classId: classB, userId: teacher },
  ]);

  const names = ["김민준", "이서연", "박지호", "최하은", "정우진", "강예린", "윤도윤", "임채원"];
  const skill = [0.85, 0.72, 0.6, 0.9, 0.45, 0.68, 0.55, 0.78];
  const students: { id: string; name: string; skill: number; cls: string }[] = [];
  for (const [i, name] of names.entries()) {
    const username = `${PREFIX}.s${String(i + 1).padStart(3, "0")}`;
    const sid = await makeUser({ email: `${username}@students.noemail.invalid`, name, role: "student", username, managed: true, password: STUDENT_PASSWORD });
    const cls = i < 6 ? classA : classB;
    await db.insert(s.academyMembers).values({ id: id("m"), academyId, userId: sid, role: "student" });
    await db.insert(s.classStudents).values({ classId: cls, studentId: sid });
    students.push({ id: sid, name, skill: skill[i], cls });
  }

  // 시험지
  const pub = await db.select().from(s.questions).where(and(eq(s.questions.scope, "public"), eq(s.questions.status, "approved")));
  if (pub.length < 20) throw new Error("먼저 pnpm db:seed 를 실행하세요.");
  const pick = (pred: (q: (typeof pub)[number]) => boolean, k: number) => pub.filter(pred).slice(0, k);
  const sheetDefs = [
    { title: "고1 모의고사 대비 1회 — 대의파악·빈칸", kind: "normal", qs: pick((q) => q.category === "mock" && ["purpose", "claim", "gist", "topic", "title", "blank", "mood"].includes(q.type), 10) },
    { title: "고1 모의고사 대비 2회 — 간접쓰기·어법", kind: "normal", qs: pick((q) => q.category === "mock" && ["order", "insertion", "irrelevant", "grammar", "vocabulary", "summary", "connector"].includes(q.type), 8) },
    { title: "샘플 교재 1단원 내신 대비", kind: "normal", qs: pick((q) => q.category === "naesin", 8) },
    { title: "문법 집중: 관계사·분사", kind: "normal", qs: pick((q) => q.category === "grammar", 8) },
  ];
  const sheets: { id: string; title: string; qs: typeof pub }[] = [];
  for (const d of sheetDefs) {
    const wid = id("w");
    await db.insert(s.worksheets).values({
      id: wid,
      academyId,
      createdBy: teacher,
      title: d.title,
      kind: d.kind,
      questionCount: d.qs.length,
      totalPoints: d.qs.reduce((t, q) => t + q.points, 0),
      createdAt: daysAgo(12),
    });
    await db.insert(s.worksheetItems).values(d.qs.map((q, i) => ({ id: id("wi"), worksheetId: wid, questionId: q.id, order: i, points: q.points })));
    sheets.push({ id: wid, title: d.title, qs: d.qs });
  }

  // 숙제: 3개는 지난 숙제(채점 완료), 1개는 진행 중
  const plans = [
    { sheet: sheets[0], cls: classA, created: 10, due: 8, submitRate: 1 },
    { sheet: sheets[1], cls: classA, created: 6, due: 4, submitRate: 0.84 },
    { sheet: sheets[3], cls: classB, created: 5, due: 3, submitRate: 1 },
    { sheet: sheets[2], cls: classA, created: 1, due: -1, submitRate: 0.5 },
  ];
  for (const p of plans) {
    const aid = id("as");
    await db.insert(s.assignments).values({
      id: aid,
      academyId,
      worksheetId: p.sheet.id,
      classId: p.cls,
      title: p.sheet.title,
      createdBy: teacher,
      dueAt: daysAgo(p.due, 22),
      createdAt: daysAgo(p.created, 15),
      status: "active",
    });
    const targets = students.filter((x) => x.cls === p.cls);
    await db.insert(s.assignmentTargets).values(targets.map((t) => ({ assignmentId: aid, studentId: t.id })));
    for (const [i, st] of targets.entries()) {
      if (i / targets.length >= p.submitRate) continue;
      const subId = id("sb");
      const at = daysAgo(Math.max(0, p.due + 1 - (i % 2)), 20 + (i % 3));
      let score = 0;
      let maxScore = 0;
      let correct = 0;
      let pending = 0;
      const rows: (typeof s.answers.$inferInsert)[] = [];
      for (const q of p.sheet.qs) {
        const ans = q.answer as QuestionAnswer;
        const ok = rand() < st.skill;
        let response: AnswerResponse;
        if (ans.type === "choice") response = { choice: ok ? ans.value : ((ans.value + Math.floor(rand() * 4)) % 5) + 1 };
        else if (ans.type === "text") response = { texts: ans.values.map((v) => (ok ? v[0] : "")) };
        else response = { essay: ok ? ans.model : ans.model.split(" ").slice(0, 4).join(" ") };
        const g = gradeResponse(ans, response, q.points);
        if (g.isCorrect === null) {
          pending++;
          rows.push({ id: id("an"), submissionId: subId, questionId: q.id, response, isCorrect: null, score: null, maxScore: q.points, aiScore: ok ? q.points : q.points / 2, aiFeedback: ok ? "조건을 모두 지켰어요. 잘했어요!" : "주어진 단어를 모두 쓰지 않았어요. 조건 2를 다시 확인해 보세요.", gradedBy: "ai" });
        } else {
          rows.push({ id: id("an"), submissionId: subId, questionId: q.id, response, isCorrect: g.isCorrect, score: g.score, maxScore: g.maxScore, gradedBy: "auto", confirmed: true });
          score += g.score ?? 0;
          if (g.isCorrect) correct++;
        }
        maxScore += q.points;
      }
      await db.insert(s.submissions).values({
        id: subId,
        assignmentId: aid,
        worksheetId: p.sheet.id,
        studentId: st.id,
        status: pending ? "submitted" : "graded",
        startedAt: new Date(at.getTime() - 25 * 6e4),
        submittedAt: at,
        score,
        maxScore,
        correctCount: correct,
        totalCount: p.sheet.qs.length,
        pendingCount: pending,
        late: i === 1 && p.due > 0,
      });
      await db.insert(s.answers).values(rows);
      for (const q of p.sheet.qs) {
        const r = rows.find((x) => x.questionId === q.id)!;
        if (r.isCorrect === null) continue;
        await db.update(s.questions).set({ attempts: q.attempts + 1, corrects: q.corrects + (r.isCorrect ? 1 : 0) }).where(eq(s.questions.id, q.id));
        q.attempts++;
        if (r.isCorrect) q.corrects++;
      }
    }
  }

  // 학습 기록 (연속 학습일·달력)
  for (const [i, st] of students.entries()) {
    const days = [0, 1, 2, 3, 5, 6, 8, 9, 10, 13, 15, 17, 20].filter((d) => i % 3 !== 2 || d > 4);
    let streak = 0;
    for (const d of days) {
      const solved = 5 + Math.floor(rand() * 25);
      await db.insert(s.dailyActivity).values({ userId: st.id, date: kst(daysAgo(d)), solved, correct: Math.round(solved * st.skill), points: solved * 2 }).onConflictDoNothing();
    }
    for (let d = 0; days.includes(d); d++) streak++;
    await db.update(s.user).set({ streak, bestStreak: Math.max(streak, 5), lastActiveDate: days.includes(0) ? kst(new Date()) : kst(daysAgo(days[0])), points: 300 + Math.floor(rand() * 900) }).where(eq(s.user.id, st.id));
  }
  await db.update(s.user).set({ lastActiveDate: kst(daysAgo(6)), streak: 0 }).where(inArray(s.user.id, [students[4].id]));

  console.log("\n✔ 데모 데이터를 만들었어요.\n");
  console.log(`  운영자   ${ADMIN_EMAIL} / ${PASSWORD}`);
  console.log(`  선생님   ${TEACHER_EMAIL} / ${PASSWORD}`);
  console.log(`  학생     ${PREFIX}.s001 ~ ${PREFIX}.s008 / ${STUDENT_PASSWORD}  (로그인 화면의 [학원 학생] 탭)`);
  console.log(`  반 코드  HIGH1A (고1), MID2MW (중2)\n`);
  await client.end();
}

main().catch(async (e) => {
  console.error(e);
  await client.end();
  process.exit(1);
});
