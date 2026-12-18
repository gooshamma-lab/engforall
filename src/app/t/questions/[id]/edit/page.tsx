import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { passages, questions } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { PageHeader } from "@/components/ui";
import { QuestionEditor } from "../../editor";
import { editorOptions } from "../../editor-data";

export const metadata: Metadata = { title: "문제 고치기" };

export default async function EditQuestionPage({ params }: PageProps<"/t/questions/[id]/edit">) {
  const { id } = await params;
  const ctx = await getTeacherContext();
  const q = await db.query.questions.findFirst({ where: and(eq(questions.id, id), eq(questions.academyId, ctx.academy.id)) });
  if (!q) notFound();
  const p = q.passageId ? await db.query.passages.findFirst({ where: eq(passages.id, q.passageId) }) : null;
  const opts = await editorOptions();
  const vocab = (q.explanation?.vocab ?? p?.vocab ?? []).map((v) => `${v.word} - ${v.meaning}`).join("\n");
  return (
    <div>
      <PageHeader back={{ href: q.status === "approved" ? "/t/bank?source=academy" : "/t/review", label: q.status === "approved" ? "문제은행" : "승인 대기" }} title="문제 고치기" />
      <QuestionEditor
        types={opts.types}
        units={opts.units}
        grammar={opts.grammar}
        initial={{
          id: q.id,
          status: q.status,
          type: q.type,
          difficulty: q.difficulty,
          grade: q.grade ?? "",
          textbookUnitId: q.textbookUnitId ?? "",
          grammarPointId: q.grammarPointId ?? "",
          passage: p && !p.parts?.length ? p.body : "",
          translation: (p && !p.parts?.length ? p.translation : q.explanation?.translation) ?? "",
          content: q.content,
          answer: q.answer,
          rationale: q.explanation?.rationale ?? "",
          vocab,
        }}
      />
    </div>
  );
}
