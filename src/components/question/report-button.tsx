"use client";

import { useState, useTransition } from "react";
import { reportQuestion } from "@/server/question-actions";

const REASONS = ["정답 오류", "해설 오류", "오타·형식", "저작권", "기타"];

/** 문제 오류 신고 */
export function ReportButton({ questionId, className }: { questionId: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [detail, setDetail] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (done) return <span className="text-xs text-green-700">{done}</span>;
  return (
    <span className={className}>
      <button type="button" onClick={() => setOpen(!open)} className="text-xs font-semibold text-slate-400 hover:text-slate-700">
        🚩 오류 신고
      </button>
      {open ? (
        <span className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-2 text-sm">
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="rounded-md border border-slate-200 px-2 py-1 text-sm">
            {REASONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <input value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={500} placeholder="무엇이 잘못됐나요? (선택)" className="min-w-0 flex-1 rounded-md border border-slate-200 px-2 py-1 text-sm" />
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await reportQuestion(questionId, reason, detail);
                setDone(r.error ?? r.message ?? "신고했어요.");
              })
            }
            className="rounded-md bg-slate-800 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
          >
            보내기
          </button>
        </span>
      ) : null}
    </span>
  );
}
