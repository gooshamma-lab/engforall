"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { extractTextAction, importQuestionsAction } from "@/server/import-actions";
import { parseExamText, parsedToDraft, type ParsedQ } from "@/lib/import-parse";
import { checkDraft } from "@/lib/question-check";
import { CHOICE_MARKS, DIFFICULTY_LABELS } from "@/lib/question-types";
import { GRADES } from "@/lib/types";
import { Alert, Badge, Button, Card, Field, Input, Select, Textarea, cn } from "@/components/ui";
import { Spinner } from "@/components/forms";
import { QuestionBody } from "@/components/question/question-view";

type T = { value: string; label: string; format: string };

export function Importer({ types }: { types: T[] }) {
  const [text, setText] = useState("");
  const [items, setItems] = useState<(ParsedQ & { on: boolean })[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ tone: "red" | "green" | "amber"; text: string } | null>(null);
  const [grade, setGrade] = useState("고1");
  const [difficulty, setDifficulty] = useState(3);
  const [sourceNote, setSourceNote] = useState("");
  const [agree, setAgree] = useState(false);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const fmt = useMemo(() => new Map(types.map((t) => [t.value, t.format])), [types]);

  function recognize(src = text) {
    const qs = parseExamText(src);
    setItems(qs.map((q) => ({ ...q, on: true })));
    setOpen(null);
    setMsg(qs.length ? null : { tone: "amber", text: "문제를 찾지 못했어요. 문제 앞에 '1.' 같은 번호가 있는지 확인해 주세요." });
  }

  async function upload(f: File) {
    setUploading(true);
    setMsg(null);
    const fd = new FormData();
    fd.append("file", f);
    const r = await extractTextAction(fd);
    setUploading(false);
    if (!r.ok) return setMsg({ tone: "red", text: r.error });
    setText(r.text);
    if (!sourceNote) setSourceNote(r.name.replace(/\.[^.]+$/, ""));
    recognize(r.text);
  }

  function update(i: number, patch: Partial<ParsedQ & { on: boolean }>) {
    setItems((xs) => xs && xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  }

  const chosen = items?.filter((x) => x.on) ?? [];
  const problems = new Map(items?.map((x, i) => [i, checkDraft(x.type, parsedToDraft(x))]) ?? []);
  const ready = chosen.filter((x) => !(problems.get(items!.indexOf(x))?.length));

  return (
    <div className="space-y-6">
      {!items ? (
        <Card className="p-5 md:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <input ref={fileRef} type="file" accept=".pdf,.hwp,.hwpx,.txt" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? <Spinner /> : "📄"} 파일 올리기 (PDF·HWP·HWPX)
            </Button>
            <span className="text-sm text-slate-500">또는 아래에 시험지 내용을 붙여 넣으세요.</span>
          </div>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={14}
            className="mt-4 font-passage text-sm"
            placeholder={"18. 다음 글의 목적으로 가장 적절한 것은?\nDear Parents, ...\n① ...  ② ...  ③ ...  ④ ...  ⑤ ...\n\n[정답]\n18 ③  19 ②"}
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button onClick={() => recognize()} disabled={!text.trim()}>
              자동 인식
            </Button>
            <p className="text-xs text-slate-500">팁: 맨 아래에 ‘[정답] 18 ③ 19 ②’ 형태의 정답표가 있으면 정답도 함께 읽어요. 스캔 이미지 PDF는 읽을 수 없어요.</p>
          </div>
          {msg ? <Alert tone={msg.tone} className="mt-4">{msg.text}</Alert> : null}
        </Card>
      ) : (
        <>
          <Card className="p-5">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 text-sm text-slate-600">
                <b className="text-slate-900">{items.length}문제</b>를 찾았어요. 유형과 정답을 확인하고, 펼쳐서 내용을 고칠 수 있어요.
              </div>
              <Button variant="ghost" onClick={() => setItems(null)}>
                ← 다시 붙여넣기
              </Button>
            </div>
          </Card>
          <div className="space-y-3">
            {items.map((q, i) => {
              const issues = problems.get(i) ?? [];
              const format = fmt.get(q.type);
              const d = parsedToDraft(q);
              return (
                <Card key={i} className={cn("overflow-hidden", !q.on && "opacity-60")}>
                  <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                    <input type="checkbox" checked={q.on} onChange={(e) => update(i, { on: e.target.checked })} className="h-4 w-4 accent-brand-600" aria-label={`${q.no}번 등록`} />
                    <span className="w-10 font-bold text-slate-900">{q.no}번</span>
                    <div className="w-40">
                      <Select value={q.type} onChange={(e) => update(i, { type: e.target.value })} className="h-9 py-1 text-sm">
                        {types.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                    {format === "mcq" ? (
                      <div className="flex gap-1">
                        {CHOICE_MARKS.map((m, k) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => update(i, { answer: k + 1 })}
                            className={cn("h-8 w-8 rounded-full border text-sm font-bold", q.answer === k + 1 ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 text-slate-500 hover:bg-slate-50")}
                            aria-label={`정답 ${m}`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="w-64">
                        <Input value={typeof q.answer === "string" ? q.answer : ""} onChange={(e) => update(i, { answer: e.target.value })} placeholder="정답 (칸이 여럿이면 / 로 구분)" className="h-9 py-1 text-sm" />
                      </div>
                    )}
                    <span className="flex-1" />
                    {issues.length ? <Badge tone="amber">{issues[0]}</Badge> : q.warnings.length ? <Badge tone="amber">{q.warnings[0]}</Badge> : <Badge tone="green">확인됨</Badge>}
                    <button type="button" onClick={() => setOpen(open === i ? null : i)} className="text-sm font-semibold text-brand-700">
                      {open === i ? "접기" : "펼치기"}
                    </button>
                  </div>
                  {open === i ? (
                    <div className="grid gap-5 border-t border-slate-100 p-4 lg:grid-cols-2">
                      <div className="space-y-3">
                        <Field label="발문">
                          <Input value={q.instruction} onChange={(e) => update(i, { instruction: e.target.value })} />
                        </Field>
                        {q.given !== undefined ? (
                          <Field label="주어진 문장·보기">
                            <Textarea rows={2} value={q.given} onChange={(e) => update(i, { given: e.target.value })} className="font-passage text-sm" />
                          </Field>
                        ) : null}
                        <Field label="지문 (마크업: <u1>밑줄</u1>, <blank>, <pos1> …)">
                          <Textarea rows={8} value={q.passage} onChange={(e) => update(i, { passage: e.target.value })} className="font-passage text-sm" />
                        </Field>
                        {format === "mcq" ? (
                          <div className="space-y-1.5">
                            {(q.choices ?? ["", "", "", "", ""]).map((c, k) => (
                              <div key={k} className="flex items-center gap-2">
                                <span className="w-5 text-sm text-slate-500">{CHOICE_MARKS[k]}</span>
                                <Input
                                  value={c}
                                  onChange={(e) => update(i, { choices: (q.choices ?? ["", "", "", "", ""]).map((x, j) => (j === k ? e.target.value : x)) })}
                                  className="h-9 py-1 text-sm"
                                />
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <QuestionBody q={{ id: String(i), type: q.type, format: format ?? "mcq", content: d.content }} passage={d.passage ? { id: "p", body: d.passage.body } : null} />
                      </div>
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>

          <Card className="p-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="학년">
                <Select value={grade} onChange={(e) => setGrade(e.target.value)}>
                  <option value="">-</option>
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="난이도">
                <Select value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))}>
                  {[1, 2, 3, 4, 5].map((d) => (
                    <option key={d} value={d}>
                      {DIFFICULTY_LABELS[d]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="출처 메모">
                <Input value={sourceNote} onChange={(e) => setSourceNote(e.target.value)} placeholder="예: 2025 고1 3월 학력평가" maxLength={200} />
              </Field>
            </div>
            <label className="mt-4 flex items-start gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 accent-brand-600" />
              <span>
                가져온 문제는 <b>우리 학원 안에서 수업 목적으로만</b> 사용하고, 다른 학원·외부에 공유하지 않아요. 기출·교재 문제의 저작권은 원저작자에게 있어요.
              </span>
            </label>
            {msg ? <Alert tone={msg.tone} className="mt-4">{msg.text}</Alert> : null}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button
                disabled={!agree || !ready.length || pending}
                onClick={() =>
                  start(async () => {
                    const r = await importQuestionsAction(
                      ready.map(({ on: _on, ...q }) => q),
                      { grade, difficulty, sourceNote },
                    );
                    if (!r.ok) return setMsg({ tone: "red", text: r.error });
                    setMsg({ tone: r.failed.length ? "amber" : "green", text: `${r.made}문제를 등록했어요.${r.failed.length ? ` 등록하지 못한 문제: ${r.failed.join(", ")}` : ""}` });
                    setItems((xs) => xs && xs.map((x) => (ready.includes(x) ? { ...x, on: false } : x)));
                  })
                }
              >
                {pending ? <Spinner /> : null}
                {ready.length}문제 등록
              </Button>
              {chosen.length > ready.length ? <span className="text-sm text-amber-700">문제가 있는 {chosen.length - ready.length}문제는 고친 뒤 등록돼요.</span> : null}
              <Link href="/t/bank?source=academy" className="ml-auto text-sm font-semibold text-brand-700">
                우리 학원 문제 보기 →
              </Link>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
