import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { classes } from "@/db/schema";
import { getTeacherContext } from "@/lib/session";
import { getGrammarTree, getTextbooksWithUnits } from "@/server/curriculum";
import { PageHeader } from "@/components/ui";
import { GenerateForm } from "./generate-form";

export const metadata: Metadata = { title: "새 시험지" };

export default async function NewWorksheetPage({ searchParams }: PageProps<"/t/worksheets/new">) {
  const ctx = await getTeacherContext();
  const sp = await searchParams;
  const [textbooks, grammar, cls] = await Promise.all([
    getTextbooksWithUnits(),
    getGrammarTree(),
    db.select({ id: classes.id, name: classes.name }).from(classes).where(and(eq(classes.academyId, ctx.academy.id), eq(classes.archived, false))),
  ]);
  return (
    <div>
      <PageHeader title="새 시험지 만들기" desc="조건을 고르면 문제은행에서 자동으로 채워요. 만든 뒤 문제를 하나씩 바꿀 수 있어요." back={{ href: "/t/worksheets", label: "시험지" }} />
      <GenerateForm textbooks={textbooks} grammar={grammar} classes={cls} initialScope={typeof sp.scope === "string" ? sp.scope : "mock"} />
    </div>
  );
}
