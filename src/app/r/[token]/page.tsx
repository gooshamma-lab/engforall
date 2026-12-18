import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { academies, reports } from "@/db/schema";
import { APP } from "@/lib/config";
import { ReportView } from "@/components/report/report-view";

export const metadata: Metadata = { title: "학습 리포트", robots: { index: false, follow: false } };

export default async function ParentReport({ params }: PageProps<"/r/[token]">) {
  const { token } = await params;
  if (!/^[A-Za-z0-9]{16,64}$/.test(token)) notFound();
  const r = await db.query.reports.findFirst({ where: eq(reports.token, token) });
  if (!r) notFound();
  const ac = r.academyId ? await db.query.academies.findFirst({ where: eq(academies.id, r.academyId), columns: { logoUrl: true } }) : null;
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 md:py-10">
      <div className="mx-auto max-w-3xl">
        <ReportView data={r.data} comment={r.teacherComment} logoUrl={ac?.logoUrl} />
        <p className="mt-8 text-center text-xs text-slate-400">
          {APP.fullName} · 이 리포트는 링크를 받은 분만 볼 수 있어요.
        </p>
      </div>
    </div>
  );
}
