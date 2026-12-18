"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { ActionState } from "./forms";
import { Spinner } from "./forms";
import { buttonClass } from "./ui";

/** 서버 액션을 실행하고 결과 메시지를 옆에 보여주는 버튼 */
export function ActionButton({
  action,
  children,
  confirmText,
  variant = "outline",
  size = "md",
  className,
}: {
  action: () => Promise<ActionState | void>;
  children: ReactNode;
  confirmText?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline" | "soft";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        className={buttonClass(variant, size, className)}
        onClick={() => {
          if (confirmText && !confirm(confirmText)) return;
          start(async () => {
            const r = await action();
            if (r && (r.error || r.message)) setMsg({ text: r.error ?? r.message!, error: !!r.error });
          });
        }}
      >
        {pending ? <Spinner /> : null}
        {children}
      </button>
      {msg ? <span className={msg.error ? "text-sm text-red-600" : "text-sm text-emerald-700"}>{msg.text}</span> : null}
    </span>
  );
}
