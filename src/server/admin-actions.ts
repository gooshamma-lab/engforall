"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { academies, passages, questionReports, questions, session, textbookUnits, textbooks, user, wordLists, words } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { newId } from "@/lib/ids";
import { GRADES, type Grade } from "@/lib/types";
import { parseWordLines } from "@/lib/vocab";
import type { ActionState } from "@/components/forms";
import { AI_TYPES, generateDrafts, verifyDraft } from "./ai/generate";
import { AiNotConfiguredError, aiAvailable } from "./ai/provider";
import { logAiJob, saveDraft } from "./question-save";
import { notify } from "./notify";

/* ───────────── 공용 문제 검수 ───────────── */

export async function adminApprove(ids: string[]) {
  await requireAdmin();
  const list = ids.map(String).slice(0, 200);
  const rows = await db.select({ id: questions.id, passageId: questions.passageId }).from(questions).where(and(inArray(questions.id, list), eq(questions.scope, "public")));
  if (!rows.length) return { error: "승인할 문제가 없어요." };
  await db.update(questions).set({ status: "approved", updatedAt: new Date() }).where(inArray(questions.id, rows.map((r) => r.id)));
  const pids = rows.map((r) => r.passageId).filter((x): x is string => !!x);
  if (pids.length) await db.update(passages).set({ status: "approved" }).where(inArray(passages.id, pids));
  revalidatePath("/admin/review");
  return { ok: true, message: `${rows.length}문제를 공용으로 공개했어요.` };
}

export async function adminApproveAllVerified() {
  await requireAdmin();
  const rows = await db.select({ id: questions.id, v: questions.aiVerification }).from(questions).where(and(eq(questions.scope, "public"), eq(questions.status, "pending")));
  const ok = rows.filter((r) => r.v?.ok).map((r) => r.id);
  if (!ok.length) return { error: "AI 검수 통과 문제가 없어요." };
  return adminApprove(ok);
}

/** 공용 문제 비공개(반려) — 이미 숙제에 쓰인 문제도 있으므로 지우지 않고 숨긴다 */
export async function adminReject(id: string) {
  await requireAdmin();
  await db.update(questions).set({ status: "rejected", updatedAt: new Date() }).where(and(eq(questions.id, String(id)), eq(questions.scope, "public")));
  revalidatePath("/admin/review");
  return { ok: true, message: "비공개로 돌렸어요." };
}

export async function resolveReport(id: string, action: "resolved" | "dismissed") {
  await requireAdmin();
  const r = await db.query.questionReports.findFirst({ where: eq(questionReports.id, String(id)) });
  if (!r) return { error: "신고를 찾을 수 없어요." };
  await db.update(questionReports).set({ status: action === "resolved" ? "resolved" : "dismissed" }).where(eq(questionReports.id, r.id));
  if (action === "resolved") {
    await notify([r.userId], { type: "report", title: "신고한 문제를 확인했어요", body: "알려 주셔서 고마워요. 문제를 고쳤어요." });
  }
  revalidatePath("/admin/review");
  return { ok: true };
}

/** 신고된 문제를 바로 비공개 */
export async function hideReportedQuestion(reportId: string) {
  await requireAdmin();
  const r = await db.query.questionReports.findFirst({ where: eq(questionReports.id, String(reportId)) });
  if (!r) return { error: "신고를 찾을 수 없어요." };
  await db.update(questions).set({ status: "rejected", updatedAt: new Date() }).where(eq(questions.id, r.questionId));
  await db.update(questionReports).set({ status: "resolved" }).where(eq(questionReports.questionId, r.questionId));
  revalidatePath("/admin/review");
  return { ok: true, message: "문제를 비공개로 돌렸어요." };
}

/** 정답 고치기 (객관식) */
export async function adminFixChoiceAnswer(questionId: string, value: number) {
  await requireAdmin();
  const v = Math.round(Number(value));
  if (!(v >= 1 && v <= 5)) return { error: "1~5 중에 골라 주세요." };
  const q = await db.query.questions.findFirst({ where: eq(questions.id, String(questionId)) });
  if (!q || q.answer.type !== "choice") return { error: "객관식 문제만 여기서 고칠 수 있어요." };
  await db.update(questions).set({ answer: { type: "choice", value: v }, updatedAt: new Date() }).where(eq(questions.id, q.id));
  revalidatePath("/admin/review");
  return { ok: true, message: `정답을 ${v}번으로 바꿨어요. (이미 채점된 답안은 바뀌지 않아요)` };
}

/* ───────────── AI 대량 생성 (공용) ───────────── */

export async function adminGenerate(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireAdmin();
  if (!aiAvailable()) return { error: new AiNotConfiguredError().message };
  const types = fd.getAll("types").map(String).filter((t) => AI_TYPES.includes(t)).slice(0, 6);
  if (!types.length) return { error: "유형을 하나 이상 골라 주세요." };
  const per = Math.max(1, Math.min(5, Number(fd.get("per") ?? 3) || 3));
  const difficulty = Math.max(1, Math.min(5, Number(fd.get("difficulty") ?? 3) || 3));
  const g = String(fd.get("grade") ?? "");
  const grade = (GRADES as string[]).includes(g) ? (g as Grade) : null;
  const topic = String(fd.get("topic") ?? "").trim().slice(0, 100) || null;
  let made = 0;
  const errors: string[] = [];
  for (const type of types) {
    try {
      const drafts = await generateDrafts({ type, difficulty, grade, count: per, topic });
      for (const d of drafts) {
        const verification = d.issues.length
          ? { ok: false, notes: d.issues.join(" · "), checkedAt: new Date().toISOString() }
          : await verifyDraft(type, d).catch(() => ({ ok: false, notes: "AI 검수 실패", checkedAt: new Date().toISOString() }));
        await saveDraft(d, { type, difficulty, grade, scope: "public", academyId: null, createdBy: u.id, status: "pending", source: "ai", verification });
        made++;
      }
      await logAiJob(u.id, "admin-generate", { type, per, difficulty, grade }, drafts.length);
    } catch (e) {
      const msg = String((e as Error)?.message ?? e);
      errors.push(`${type}: ${/429|RESOURCE_EXHAUSTED/.test(msg) ? "사용량 초과" : "실패"}`);
      await logAiJob(u.id, "admin-generate", { type }, 0, msg.slice(0, 500));
      if (/429|RESOURCE_EXHAUSTED/.test(msg)) break;
    }
  }
  revalidatePath("/admin/review");
  if (!made) return { error: `만들지 못했어요. ${errors.join(", ")}` };
  return { ok: true, message: `${made}문제를 만들어 검수 대기에 넣었어요.${errors.length ? ` (${errors.join(", ")})` : ""}` };
}

/* ───────────── 교과서·단원·본문 ───────────── */

export async function createTextbook(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const publisher = String(fd.get("publisher") ?? "").trim().slice(0, 40);
  const title = String(fd.get("title") ?? "").trim().slice(0, 60);
  const grade = String(fd.get("grade") ?? "");
  const year = Number(fd.get("year")) || null;
  if (!publisher || !title || !(GRADES as string[]).includes(grade)) return { error: "출판사, 교과서 이름, 학년을 입력해 주세요." };
  const id = newId();
  await db.insert(textbooks).values({ id, publisher, title, grade, year });
  const units = String(fd.get("units") ?? "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 30);
  if (units.length) await db.insert(textbookUnits).values(units.map((t, i) => ({ id: newId(), textbookId: id, order: i + 1, title: t.slice(0, 80) })));
  redirect(`/admin/content/${id}`);
}

export async function deleteTextbook(id: string) {
  await requireAdmin();
  await db.delete(textbooks).where(eq(textbooks.id, String(id)));
  redirect("/admin/content");
}

export async function addUnit(textbookId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const title = String(fd.get("title") ?? "").trim().slice(0, 80);
  if (!title) return { error: "단원 이름을 입력해 주세요." };
  const existing = await db.select({ order: textbookUnits.order }).from(textbookUnits).where(eq(textbookUnits.textbookId, String(textbookId)));
  await db.insert(textbookUnits).values({ id: newId(), textbookId: String(textbookId), order: Math.max(0, ...existing.map((e) => e.order)) + 1, title });
  revalidatePath(`/admin/content/${textbookId}`);
  return { ok: true, message: "단원을 추가했어요." };
}

export async function renameUnit(unitId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const title = String(fd.get("title") ?? "").trim().slice(0, 80);
  if (!title) return { error: "이름을 입력해 주세요." };
  await db.update(textbookUnits).set({ title }).where(eq(textbookUnits.id, String(unitId)));
  revalidatePath("/admin/content");
  return { ok: true, message: "저장했어요." };
}

export async function deleteUnit(unitId: string) {
  await requireAdmin();
  const u = await db.query.textbookUnits.findFirst({ where: eq(textbookUnits.id, String(unitId)) });
  if (!u) return { error: "단원이 없어요." };
  await db.delete(textbookUnits).where(eq(textbookUnits.id, u.id));
  revalidatePath(`/admin/content/${u.textbookId}`);
  return { ok: true };
}

/** 단원 본문 등록: 지문 + 해석 + 어휘(→ 단어장 자동 생성) */
export async function savePassage(unitId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireAdmin();
  const unit = await db.query.textbookUnits.findFirst({ where: eq(textbookUnits.id, String(unitId)) });
  if (!unit) return { error: "단원이 없어요." };
  const tb = await db.query.textbooks.findFirst({ where: eq(textbooks.id, unit.textbookId) });
  const passageId = String(fd.get("passageId") ?? "") || null;
  const title = String(fd.get("title") ?? "").trim().slice(0, 80) || null;
  const body = String(fd.get("body") ?? "").replace(/\r\n/g, "\n").trim();
  const translation = String(fd.get("translation") ?? "").replace(/\r\n/g, "\n").trim() || null;
  const vocab = parseWordLines(String(fd.get("vocab") ?? "")).map((w) => ({ word: w.word, meaning: w.meaning }));
  const sourceNote = String(fd.get("sourceNote") ?? "").trim().slice(0, 200) || null;
  if (body.split(/\s+/).length < 10) return { error: "본문을 입력해 주세요." };
  const values = {
    scope: "public",
    academyId: null,
    createdBy: u.id,
    title,
    body,
    translation,
    vocab: vocab.length ? vocab : null,
    source: "textbook",
    sourceNote,
    textbookUnitId: unit.id,
    grade: tb?.grade ?? null,
    wordCount: body.split(/\s+/).filter(Boolean).length,
    status: "approved",
  };
  let id = passageId;
  if (id) await db.update(passages).set(values).where(and(eq(passages.id, id), eq(passages.textbookUnitId, unit.id)));
  else {
    id = newId();
    await db.insert(passages).values({ id, ...values });
  }
  // 본문 어휘 → 공용 단어장
  if (vocab.length) {
    const listId = `wl-${id}`;
    const listTitle = `${tb?.title ?? ""} ${unit.title}${title ? ` · ${title}` : ""} 어휘`.trim();
    await db
      .insert(wordLists)
      .values({ id: listId, scope: "public", createdBy: u.id, title: listTitle, grade: tb?.grade ?? null, textbookUnitId: unit.id, passageId: id })
      .onConflictDoUpdate({ target: wordLists.id, set: { title: listTitle } });
    await db.delete(words).where(eq(words.listId, listId));
    await db.insert(words).values(vocab.map((w, i) => ({ id: newId(), listId, word: w.word, meaning: w.meaning, order: i })));
  }
  revalidatePath(`/admin/content/${unit.textbookId}`);
  return { ok: true, message: passageId ? "본문을 고쳤어요." : "본문을 등록했어요. 선생님들이 내신 문제를 만들 때 쓸 수 있어요." };
}

export async function deletePassage(passageId: string) {
  await requireAdmin();
  const p = await db.query.passages.findFirst({ where: eq(passages.id, String(passageId)) });
  if (!p) return { error: "본문이 없어요." };
  const used = await db.query.questions.findFirst({ where: eq(questions.passageId, p.id), columns: { id: true } });
  if (used) return { error: "이 본문으로 만든 문제가 있어 지울 수 없어요. 문제를 먼저 비공개하세요." };
  await db.delete(passages).where(eq(passages.id, p.id));
  revalidatePath("/admin/content");
  return { ok: true };
}

/* ───────────── 회원·학원 ───────────── */

export async function setUserDisabled(userId: string, disabled: boolean) {
  const me = await requireAdmin();
  if (String(userId) === me.id) return { error: "내 계정은 정지할 수 없어요." };
  await db.update(user).set({ disabled: !!disabled }).where(eq(user.id, String(userId)));
  if (disabled) await db.delete(session).where(eq(session.userId, String(userId)));
  revalidatePath("/admin/users");
  return { ok: true, message: disabled ? "정지했어요." : "정지를 풀었어요." };
}

export async function setUserRole(userId: string, role: string) {
  const me = await requireAdmin();
  if (!["teacher", "student", "admin"].includes(role)) return { error: "역할이 올바르지 않아요." };
  if (String(userId) === me.id && role !== "admin") return { error: "내 운영자 권한은 여기서 뺄 수 없어요." };
  await db.update(user).set({ role }).where(and(eq(user.id, String(userId)), ne(user.managed, true)));
  revalidatePath("/admin/users");
  return { ok: true, message: "역할을 바꿨어요." };
}

export async function setAcademyStatus(academyId: string, status: "active" | "suspended") {
  await requireAdmin();
  await db.update(academies).set({ status: status === "suspended" ? "suspended" : "active" }).where(eq(academies.id, String(academyId)));
  revalidatePath("/admin/academies");
  return { ok: true, message: status === "suspended" ? "학원 이용을 멈췄어요." : "학원 이용을 다시 열었어요." };
}
