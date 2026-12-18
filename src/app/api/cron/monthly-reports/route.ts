import { and, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { academies, academyMembers, dailyActivity, reports } from "@/db/schema";
import { kstDate } from "@/lib/dates";
import { cronAuthorized } from "@/server/cron-auth";
import { createReportRecord, monthRange } from "@/server/reports";
import { notify } from "@/server/notify";

export const maxDuration = 300;

/** 매달 1일: 지난달 학부모 리포트 자동 생성 (그 달에 학습 기록이 있는 학생만) */
async function run(req: Request) {
  if (!cronAuthorized(req)) return new Response("Unauthorized", { status: 401 });
  const [y, m] = kstDate().split("-").map(Number);
  const r = m === 1 ? monthRange(y - 1, 12) : monthRange(y, m - 1);
  const acs = await db.select().from(academies).where(eq(academies.status, "active"));
  let made = 0;
  for (const ac of acs) {
    const students = await db
      .select({ id: academyMembers.userId })
      .from(academyMembers)
      .where(and(eq(academyMembers.academyId, ac.id), eq(academyMembers.role, "student")));
    if (!students.length) continue;
    const active = await db
      .selectDistinct({ id: dailyActivity.userId })
      .from(dailyActivity)
      .where(and(inArray(dailyActivity.userId, students.map((s) => s.id)), gte(dailyActivity.date, r.start), sql`${dailyActivity.date} <= ${r.end}`));
    let n = 0;
    for (const s of active) {
      // 같은 기간 자동 리포트가 이미 있으면 건너뜀 (중복 실행 대비)
      const dup = await db.query.reports.findFirst({
        where: and(eq(reports.studentId, s.id), eq(reports.academyId, ac.id), eq(reports.periodStart, r.start), eq(reports.periodEnd, r.end), isNull(reports.createdBy)),
      });
      if (dup) continue;
      await createReportRecord({ studentId: s.id, academy: ac, start: r.start, end: r.end, label: r.label, createdBy: null });
      n++;
    }
    if (n) {
      const teachers = await db
        .select({ id: academyMembers.userId })
        .from(academyMembers)
        .where(and(eq(academyMembers.academyId, ac.id), inArray(academyMembers.role, ["owner", "teacher"])));
      await notify(
        teachers.map((t) => t.id),
        { type: "report", title: `${r.label} 학부모 리포트 ${n}개가 준비됐어요`, body: "선생님 한마디를 적고 학부모님께 링크를 보내 주세요.", link: "/t/reports", email: true },
      );
    }
    made += n;
  }
  return Response.json({ ok: true, period: r.label, made });
}

export const GET = run;
export const POST = run;
