"use client";

import { useActionState, useState, useTransition } from "react";
import { addStudentsAction, resetPasswordAction } from "@/server/class-actions";
import { FormMessage, SubmitButton, type ActionState } from "@/components/forms";
import { Button, Textarea } from "@/components/ui";

type Cred = { name: string; username: string; password: string };

export function CredentialTable({ rows, academyName, loginUrl }: { rows: Cred[]; academyName: string; loginUrl: string }) {
  if (!rows.length) return null;
  const copy = () => {
    const text = rows.map((r) => `${r.name}\t${r.username}\t${r.password}`).join("\n");
    navigator.clipboard?.writeText(`이름\t아이디\t비밀번호\n${text}`);
  };
  const print = () => {
    const w = window.open("", "_blank", "width=800,height=900");
    if (!w) return;
    const cards = rows
      .map(
        (r) => `<div class="c"><div class="a">${esc(academyName)}</div><div class="n">${esc(r.name)}</div>
<div>아이디 <b>${esc(r.username)}</b></div><div>비밀번호 <b>${esc(r.password)}</b></div>
<div class="u">${esc(loginUrl)} → [학원 학생] 탭에서 로그인</div></div>`,
      )
      .join("");
    w.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>학생 계정 안내</title><style>
body{font-family:Pretendard,system-ui,sans-serif;margin:16px}.g{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.c{border:1px dashed #94a3b8;border-radius:8px;padding:12px 14px;font-size:14px;line-height:1.7;break-inside:avoid}
.a{font-size:12px;color:#64748b}.n{font-size:17px;font-weight:700}.u{font-size:11px;color:#64748b;margin-top:4px}b{font-family:ui-monospace,monospace}
</style></head><body><div class="g">${cards}</div><script>window.onload=()=>window.print()</script></body></html>`);
    w.document.close();
  };
  return (
    <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/50">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 px-4 py-2.5">
        <span className="text-sm font-semibold text-emerald-900">
          새 계정 {rows.length}개 — 비밀번호는 지금만 보여요. 꼭 저장하거나 인쇄해 두세요.
        </span>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={copy}>
            복사
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={print}>
            안내 카드 인쇄
          </Button>
        </div>
      </div>
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-slate-500">
          <tr>
            <th className="px-4 py-2">이름</th>
            <th className="px-4 py-2">아이디</th>
            <th className="px-4 py-2">비밀번호</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.username} className="border-t border-emerald-100">
              <td className="px-4 py-2 font-semibold">{r.name}</td>
              <td className="px-4 py-2 font-mono">{r.username}</td>
              <td className="px-4 py-2 font-mono">{r.password}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function AddStudentsForm({ classId, prefix, academyName, loginUrl }: { classId: string; prefix: string; academyName: string; loginUrl: string }) {
  const [state, action] = useActionState(addStudentsAction, null as ActionState);
  const rows = (state?.data as Cred[] | undefined) ?? [];
  return (
    <form action={action}>
      <input type="hidden" name="classId" value={classId} />
      <Textarea
        name="lines"
        rows={6}
        placeholder={"한 줄에 한 명씩 입력하세요.\n김민준\n이서연 seoyeon\n박지호 jiho 1234"}
        className="font-mono text-sm"
      />
      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
        이름만 쓰면 아이디(<span className="font-mono">{prefix}.s001</span>…)와 비밀번호가 자동으로 만들어져요. 이름 뒤에 아이디, 비밀번호를
        이어서 쓸 수도 있어요. 엑셀에서 복사해 붙여 넣어도 돼요.
      </p>
      <div className="mt-3">
        <SubmitButton pendingText="만드는 중…">계정 만들기</SubmitButton>
      </div>
      <FormMessage state={state} />
      <CredentialTable rows={rows} academyName={academyName} loginUrl={loginUrl} />
    </form>
  );
}

export function ResetPasswordButton({ studentId, name }: { studentId: string; name: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      {result ? <span className="rounded bg-amber-50 px-2 py-0.5 font-mono text-xs text-amber-800">{result}</span> : null}
      <button
        type="button"
        disabled={pending}
        className="text-xs font-semibold text-slate-500 hover:text-brand-700 disabled:opacity-50"
        onClick={() => {
          if (!confirm(`${name} 학생의 비밀번호를 새로 만들까요?`)) return;
          start(async () => {
            const r = await resetPasswordAction(studentId);
            setResult(r?.error ?? (r?.data as { password: string } | undefined)?.password ?? null);
          });
        }}
      >
        {pending ? "…" : "비번 초기화"}
      </button>
    </span>
  );
}
