import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { passages, textbookUnits, textbooks } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { addUnit, deletePassage, deleteTextbook, deleteUnit, renameUnit, savePassage } from "@/server/admin-actions";
import { ActionButton } from "@/components/action-button";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/forms";
import { Badge, Card, Field, Input, PageHeader, Textarea } from "@/components/ui";

export const metadata: Metadata = { title: "교과서 관리" };

function PassageForm({ unitId, p }: { unitId: string; p?: typeof passages.$inferSelect }) {
  return (
    <ActionForm action={savePassage.bind(null, unitId)} className="space-y-3">
      {p ? <input type="hidden" name="passageId" value={p.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="본문 제목 (선택)">
          <Input name="title" defaultValue={p?.title ?? ""} placeholder="예: Main Reading" />
        </Field>
        <Field label="출처·라이선스 메모">
          <Input name="sourceNote" defaultValue={p?.sourceNote ?? ""} placeholder="예: OO출판사 이용 허락 2026-03" />
        </Field>
      </div>
      <Field label="본문 (영어)">
        <Textarea name="body" rows={8} defaultValue={p?.body ?? ""} className="font-passage" required />
      </Field>
      <Field label="해석">
        <Textarea name="translation" rows={5} defaultValue={p?.translation ?? ""} />
      </Field>
      <Field label="어휘 (한 줄에 '단어 - 뜻') — 단원 단어장이 자동으로 만들어져요">
        <Textarea name="vocab" rows={4} defaultValue={(p?.vocab ?? []).map((v) => `${v.word} - ${v.meaning}`).join("\n")} className="font-mono text-sm" />
      </Field>
      <SubmitButton size="sm">{p ? "본문 저장" : "본문 등록"}</SubmitButton>
    </ActionForm>
  );
}

export default async function TextbookPage({ params }: PageProps<"/admin/content/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const tb = await db.query.textbooks.findFirst({ where: eq(textbooks.id, id) });
  if (!tb) notFound();
  const units = await db.select().from(textbookUnits).where(eq(textbookUnits.textbookId, id)).orderBy(asc(textbookUnits.order));
  const ps = units.length ? await db.select().from(passages).where(inArray(passages.textbookUnitId, units.map((u) => u.id))) : [];
  return (
    <div>
      <PageHeader
        back={{ href: "/admin/content", label: "교과서·단원" }}
        title={
          <span className="flex items-center gap-2">
            {tb.title} <Badge tone="blue">{tb.grade}</Badge>
          </span>
        }
        desc={`${tb.publisher}${tb.year ? ` · ${tb.year}` : ""}`}
        action={
          <form action={deleteTextbook.bind(null, tb.id)}>
            <ConfirmButton message="교과서와 모든 단원을 지울까요? (본문으로 만든 문제는 단원 연결만 풀려요)" className="text-sm font-semibold text-slate-400 hover:text-red-600">
              교과서 삭제
            </ConfirmButton>
          </form>
        }
      />
      <div className="space-y-4">
        {units.map((u) => {
          const mine = ps.filter((p) => p.textbookUnitId === u.id);
          return (
            <Card key={u.id} className="p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-bold text-slate-400">{u.order}</span>
                <ActionForm action={renameUnit.bind(null, u.id)} className="flex flex-1 items-center gap-2">
                  <Input name="title" defaultValue={u.title} className="font-semibold" />
                  <SubmitButton size="sm" variant="ghost">
                    저장
                  </SubmitButton>
                </ActionForm>
                <Badge>본문 {mine.length}</Badge>
                <ActionButton action={deleteUnit.bind(null, u.id)} variant="ghost" size="sm" confirmText="단원을 지울까요?">
                  삭제
                </ActionButton>
              </div>
              <div className="mt-4 space-y-3">
                {mine.map((p) => (
                  <details key={p.id} className="rounded-xl border border-slate-200 p-4">
                    <summary className="cursor-pointer text-sm font-semibold text-slate-800">
                      {p.title ?? "본문"} <span className="font-normal text-slate-500">· {p.wordCount ?? "?"}단어</span>
                    </summary>
                    <div className="mt-3">
                      <PassageForm unitId={u.id} p={p} />
                      <div className="mt-2">
                        <ActionButton action={deletePassage.bind(null, p.id)} variant="ghost" size="sm" confirmText="본문을 지울까요?">
                          본문 삭제
                        </ActionButton>
                      </div>
                    </div>
                  </details>
                ))}
                <details className="rounded-xl border border-dashed border-slate-300 p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-brand-700">+ 본문 등록</summary>
                  <div className="mt-3">
                    <PassageForm unitId={u.id} />
                  </div>
                </details>
              </div>
            </Card>
          );
        })}
        <Card className="p-5">
          <ActionForm action={addUnit.bind(null, tb.id)} className="flex gap-2">
            <Input name="title" placeholder="새 단원 이름" required />
            <SubmitButton variant="outline">단원 추가</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
