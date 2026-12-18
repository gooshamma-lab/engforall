import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { reports } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { APP } from "@/lib/config";
import { deleteReport, updateReportComment } from "@/server/report-actions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/forms";
import { Alert, Card, LinkButton, PageHeader, Textarea } from "@/components/ui";
import { ReportView } from "@/components/report/report-view";
import { CopyLink } from "./copy-link";

export const metadata: Metadata = { title: "리포트" };

export default async function ReportPage({ params, searchParams }: PageProps<"/t/reports/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const ctx = await getTeacherContext();
  const r = await db.query.reports.findFirst({ where: and(eq(reports.id, id), eq(reports.academyId, ctx.academy.id)) });
  if (!r) notFound();
  const url = `${APP.url}/r/${r.token}`;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        back={{ href: "/t/reports", label: "리포트" }}
        title={`${r.data.studentName} · ${r.data.periodLabel}`}
        action={
          <LinkButton href={`/r/${r.token}`} target="_blank" variant="outline">
            학부모 화면 보기
          </LinkButton>
        }
      />
      {sp.created ? <Alert tone="green" className="mb-4">리포트를 만들었어요. 아래 링크를 학부모님께 카카오톡·문자로 보내 주세요.</Alert> : null}
      <Card className="mb-6 p-5">
        <h2 className="text-[15px] font-bold text-slate-900">학부모 공유 링크</h2>
        <p className="mt-1 text-sm text-slate-500">링크를 아는 사람만 볼 수 있어요. 로그인은 필요 없어요.</p>
        <CopyLink url={url} />
        <ActionForm action={updateReportComment} className="mt-5 space-y-2">
          <input type="hidden" name="id" value={r.id} />
          <label className="text-sm font-semibold text-slate-700">선생님 한마디</label>
          <Textarea name="comment" rows={4} defaultValue={r.teacherComment ?? ""} placeholder="학부모님께 전할 말을 적어 주세요." />
          <div className="flex items-center justify-between">
            <SubmitButton size="sm">저장</SubmitButton>
          </div>
        </ActionForm>
        <form action={deleteReport.bind(null, r.id)} className="mt-4 border-t border-slate-100 pt-3">
          <ConfirmButton message="리포트를 지우면 공유 링크도 더 이상 열리지 않아요. 지울까요?" className="text-sm font-semibold text-slate-400 hover:text-red-600">
            리포트 삭제
          </ConfirmButton>
        </form>
      </Card>
      <ReportView data={r.data} comment={r.teacherComment} logoUrl={ctx.academy.logoUrl} />
    </div>
  );
}
