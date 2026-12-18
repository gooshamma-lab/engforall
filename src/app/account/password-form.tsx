"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button, Field, Input } from "@/components/ui";

export function ChangePasswordForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const currentPassword = String(fd.get("current") ?? "");
    const newPassword = String(fd.get("next") ?? "");
    if (newPassword.length < 8) return setMsg({ ok: false, text: "새 비밀번호는 8자 이상이어야 해요." });
    if (newPassword !== fd.get("next2")) return setMsg({ ok: false, text: "새 비밀번호가 서로 달라요." });
    setBusy(true);
    const res = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
    setBusy(false);
    if (res.error) return setMsg({ ok: false, text: /invalid|incorrect/i.test(res.error.message ?? "") ? "지금 비밀번호가 맞지 않아요." : (res.error.message ?? "바꾸지 못했어요.") });
    form.reset();
    setMsg({ ok: true, text: "비밀번호를 바꿨어요. 다른 기기에서는 로그아웃돼요." });
  }
  return (
    <form onSubmit={onSubmit} className="mt-3 grid max-w-sm gap-3">
      <Field label="지금 비밀번호">
        <Input name="current" type="password" autoComplete="current-password" required />
      </Field>
      <Field label="새 비밀번호 (8자 이상)">
        <Input name="next" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <Field label="새 비밀번호 확인">
        <Input name="next2" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      {msg ? <p className={msg.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{msg.text}</p> : null}
      <Button type="submit" disabled={busy} className="justify-self-start">
        {busy ? "바꾸는 중…" : "비밀번호 바꾸기"}
      </Button>
    </form>
  );
}
