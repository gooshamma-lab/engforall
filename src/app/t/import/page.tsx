import type { Metadata } from "next";
import { getTeacherContext } from "@/lib/session";
import { TYPE_MAP } from "@/lib/question-types";
import { PageHeader } from "@/components/ui";
import { CreateTabs } from "../create/tabs";
import { Importer } from "./importer";

export const metadata: Metadata = { title: "시험지 가져오기" };

export default async function ImportPage() {
  await getTeacherContext();
  const types = Object.values(TYPE_MAP)
    .filter((t) => !t.code.startsWith("vocab_") && !["long_title", "long_vocab", "set_order", "set_reference", "set_content"].includes(t.code))
    .map((t) => ({ value: t.code, label: t.label, format: t.format }));
  return (
    <div>
      <PageHeader title="문제 만들기" desc="가진 시험지를 붙여 넣거나 파일(PDF·HWP·HWPX)로 올리면 문제를 자동으로 나눠 드려요. 확인하고 고친 뒤 등록하세요." />
      <CreateTabs active="import" />
      <Importer types={types} />
    </div>
  );
}
