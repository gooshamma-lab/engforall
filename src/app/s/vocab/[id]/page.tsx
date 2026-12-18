import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStudentContext } from "@/lib/session";
import { getList, loadWords } from "@/server/vocab";
import { studentVocabTest } from "@/server/vocab-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Card, Select } from "@/components/ui";
import { Flashcards } from "./flashcards";

export const metadata: Metadata = { title: "단어장" };

export default async function StudentWordListPage({ params }: PageProps<"/s/vocab/[id]">) {
  const { id } = await params;
  const ctx = await getStudentContext();
  const list = await getList(id, ctx.academies.map((a) => a.id));
  if (!list) notFound();
  const ws = await loadWords([list.id]);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href="/s/vocab" className="text-sm font-semibold text-slate-500 hover:text-slate-800">
          ← 단어장
        </Link>
        <h1 className="mt-1 text-xl font-bold text-slate-900 md:text-2xl">{list.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{ws.length}단어</p>
      </div>
      <Flashcards listId={list.id} words={ws.map((w) => ({ id: w.id, word: w.word, meaning: w.meaning, example: w.example }))} />
      {ctx.selfStudyAllowed ? (
        <Card className="p-5">
          <h2 className="text-[15px] font-bold text-slate-900">단어 시험 보기</h2>
          <ActionForm action={studentVocabTest} className="mt-3 flex flex-wrap items-center gap-2">
            <input type="hidden" name="listId" value={list.id} />
            <Select name="kind" defaultValue="mixed" className="w-auto">
              <option value="mixed">섞어서</option>
              <option value="meaning">뜻 고르기</option>
              <option value="spelling">영단어 쓰기</option>
            </Select>
            <Select name="count" defaultValue="20" className="w-auto">
              {[10, 20, 30, 50].map((n) => (
                <option key={n} value={n}>
                  {n}문제
                </option>
              ))}
            </Select>
            <SubmitButton>시작</SubmitButton>
          </ActionForm>
        </Card>
      ) : null}
    </div>
  );
}
