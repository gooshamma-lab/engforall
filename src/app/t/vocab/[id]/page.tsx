import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTeacherContext } from "@/lib/session";
import { getList, loadWords } from "@/server/vocab";
import { createVocabTest, deleteWordList } from "@/server/vocab-actions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/forms";
import { Alert, Badge, Card, Field, PageHeader, Select } from "@/components/ui";

export const metadata: Metadata = { title: "단어장" };

export default async function WordListPage({ params, searchParams }: PageProps<"/t/vocab/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const ctx = await getTeacherContext();
  const list = await getList(id, [ctx.academy.id]);
  if (!list) notFound();
  const ws = await loadWords([list.id]);
  const mine = list.academyId === ctx.academy.id;
  return (
    <div>
      <PageHeader
        back={{ href: "/t/vocab", label: "단어장" }}
        title={
          <span className="flex items-center gap-2">
            {list.title} {list.grade ? <Badge tone="blue">{list.grade}</Badge> : null}
          </span>
        }
        desc={`${ws.length}단어`}
      />
      {sp.created ? <Alert tone="green" className="mb-6">{sp.created}개 단어로 단어장을 만들었어요.</Alert> : null}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
              <tr>
                <th className="w-12 px-4 py-2.5">#</th>
                <th className="px-3 py-2.5">단어</th>
                <th className="px-3 py-2.5">뜻</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ws.map((w, i) => (
                <tr key={w.id}>
                  <td className="px-4 py-2 tabular-nums text-slate-400">{i + 1}</td>
                  <td className="font-passage px-3 py-2 text-[15px] font-semibold text-slate-900">{w.word}</td>
                  <td className="px-3 py-2 text-slate-700">{w.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="text-[15px] font-bold text-slate-900">단어 시험지 만들기</h2>
            <p className="mt-1 text-sm text-slate-500">만든 시험지는 인쇄하거나 숙제로 낼 수 있어요. 문제는 매번 섞여서 나와요.</p>
            <ActionForm action={createVocabTest} className="mt-3 space-y-3">
              <input type="hidden" name="listId" value={list.id} />
              <Field label="문제 형식">
                <Select name="kind" defaultValue="mixed">
                  <option value="mixed">섞어서 (뜻 고르기 + 영단어 쓰기)</option>
                  <option value="meaning">뜻 고르기 (객관식)</option>
                  <option value="spelling">영단어 쓰기 (주관식)</option>
                </Select>
              </Field>
              <Field label="문제 수">
                <Select name="count" defaultValue={String(Math.min(20, ws.length))}>
                  {[10, 20, 30, 50, 100].filter((n) => n <= Math.max(10, ws.length)).map((n) => (
                    <option key={n} value={n}>
                      {n}문제
                    </option>
                  ))}
                </Select>
              </Field>
              <SubmitButton className="w-full">시험지 만들기</SubmitButton>
            </ActionForm>
          </Card>
          {mine ? (
            <form action={deleteWordList.bind(null, list.id)} className="px-1">
              <ConfirmButton message="단어장을 지울까요?" className="text-sm font-semibold text-slate-400 hover:text-red-600">
                단어장 삭제
              </ConfirmButton>
            </form>
          ) : null}
        </div>
      </div>
    </div>
  );
}
