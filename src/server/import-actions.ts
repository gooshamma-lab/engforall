"use server";

import { revalidatePath } from "next/cache";
import { getTeacherContext } from "@/lib/session";
import { TYPE_MAP } from "@/lib/question-types";
import { checkDraft } from "@/lib/question-check";
import { parsedToDraft, type ParsedQ } from "@/lib/import-parse";
import { GRADES } from "@/lib/types";
import { MAX_IMPORT_BYTES, extractFileText } from "./import-extract";
import { saveDraft } from "./question-save";

export type ExtractResult = { ok: true; text: string; name: string } | { ok: false; error: string };

/** 업로드한 시험지 파일에서 글자 뽑기 */
export async function extractTextAction(fd: FormData): Promise<ExtractResult> {
  await getTeacherContext();
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { ok: false, error: "파일을 골라 주세요." };
  if (file.size > MAX_IMPORT_BYTES) return { ok: false, error: "8MB 이하 파일만 올릴 수 있어요." };
  try {
    const text = await extractFileText(file.name, new Uint8Array(await file.arrayBuffer()));
    if (text.replace(/\s/g, "").length < 20) {
      return { ok: false, error: "글자를 찾지 못했어요. 스캔한 이미지 PDF는 글자를 읽을 수 없어요. 원본 파일이나 텍스트를 붙여 넣어 주세요." };
    }
    return { ok: true, text: text.slice(0, 200_000), name: file.name };
  } catch (e) {
    console.error("[import] extract failed", e);
    const msg = (e as Error)?.message ?? "";
    return { ok: false, error: msg.startsWith("지원하지") ? msg : "파일을 읽지 못했어요. 한글에서 'PDF로 저장' 하거나 내용을 복사해 붙여 넣어 주세요." };
  }
}

/** 인식·수정한 문제를 우리 학원 문제로 등록 */
export async function importQuestionsAction(items: ParsedQ[], meta: { grade: string; difficulty: number; sourceNote: string }) {
  const ctx = await getTeacherContext();
  if (!Array.isArray(items) || !items.length) return { ok: false as const, error: "등록할 문제를 골라 주세요." };
  if (items.length > 100) return { ok: false as const, error: "한 번에 100문제까지 등록할 수 있어요." };
  const grade = GRADES.includes(meta?.grade as never) ? meta.grade : null;
  const difficulty = Math.max(1, Math.min(5, Number(meta?.difficulty) || 3));
  const failed: string[] = [];
  let made = 0;
  for (const raw of items) {
    if (!TYPE_MAP[raw?.type]) {
      failed.push(`${raw?.no ?? "?"}번: 유형 없음`);
      continue;
    }
    const q: ParsedQ = {
      no: Number(raw.no) || 0,
      type: raw.type,
      instruction: String(raw.instruction ?? "").slice(0, 500),
      passage: String(raw.passage ?? "").slice(0, 20000),
      given: raw.given ? String(raw.given).slice(0, 3000) : undefined,
      orderParts: Array.isArray(raw.orderParts) ? raw.orderParts.slice(0, 3).map((p) => ({ label: String(p.label).slice(0, 2), text: String(p.text).slice(0, 5000) })) : undefined,
      choices: Array.isArray(raw.choices) ? raw.choices.slice(0, 5).map((c) => String(c).slice(0, 500)) : undefined,
      answer: typeof raw.answer === "number" ? raw.answer : raw.answer ? String(raw.answer).slice(0, 1000) : undefined,
      warnings: [],
    };
    const d = parsedToDraft(q);
    const issues = checkDraft(q.type, d);
    if (issues.length) {
      failed.push(`${q.no}번: ${issues[0]}`);
      continue;
    }
    await saveDraft(d, {
      type: q.type,
      difficulty,
      grade,
      scope: "academy",
      academyId: ctx.academy.id,
      createdBy: ctx.user.id,
      status: "approved",
      source: "teacher",
      sourceNote: String(meta?.sourceNote ?? "").slice(0, 200) || null,
    });
    made++;
  }
  revalidatePath("/t/bank");
  return { ok: true as const, made, failed };
}
