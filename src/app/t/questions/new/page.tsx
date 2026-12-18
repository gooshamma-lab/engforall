import type { Metadata } from "next";
import { getTeacherContext } from "@/lib/session";
import { spOne } from "@/lib/search-params";
import { TYPE_MAP } from "@/lib/question-types";
import { Alert, PageHeader } from "@/components/ui";
import { CreateTabs } from "../../create/tabs";
import { QuestionEditor } from "../editor";
import { editorOptions } from "../editor-data";

export const metadata: Metadata = { title: "문제 직접 등록" };

export default async function NewQuestionPage({ searchParams }: PageProps<"/t/questions/new">) {
  await getTeacherContext();
  const sp = await searchParams;
  const type = TYPE_MAP[spOne(sp, "type") ?? ""] ? spOne(sp, "type")! : "blank";
  const opts = await editorOptions();
  return (
    <div>
      <PageHeader title="문제 만들기" desc="직접 만든 문제는 우리 학원 문제은행에 바로 들어가요. 다른 학원에는 보이지 않아요." />
      <CreateTabs active="editor" />
      {sp.saved ? <Alert tone="green" className="mb-5">등록했어요. 다음 문제를 입력하세요.</Alert> : null}
      <QuestionEditor
        key={String(sp.saved ?? "")}
        types={opts.types}
        units={opts.units}
        grammar={opts.grammar}
        initial={{
          type,
          difficulty: 3,
          grade: "",
          textbookUnitId: spOne(sp, "unit") ?? "",
          grammarPointId: "",
          passage: "",
          translation: "",
          content: { instruction: TYPE_MAP[type].instruction },
          answer: null,
          rationale: "",
          vocab: "",
        }}
      />
    </div>
  );
}
