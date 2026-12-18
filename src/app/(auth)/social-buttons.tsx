"use client";

import { authClient } from "@/lib/auth-client";
import { useState } from "react";

const META: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  kakao: {
    label: "카카오로 계속하기",
    className: "bg-[#FEE500] text-[#191600] hover:brightness-95",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <path fill="currentColor" d="M12 3C6.48 3 2 6.5 2 10.82c0 2.79 1.86 5.24 4.66 6.62l-.95 3.48a.4.4 0 0 0 .61.44l4.12-2.73c.51.06 1.03.1 1.56.1 5.52 0 10-3.5 10-7.91S17.52 3 12 3z" />
      </svg>
    ),
  },
  naver: {
    label: "네이버로 계속하기",
    className: "bg-[#03C75A] text-white hover:brightness-95",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
        <path fill="currentColor" d="M16.27 12.85 7.38 0H0v24h7.73V11.15L16.62 24H24V0h-7.73z" />
      </svg>
    ),
  },
  google: {
    label: "Google로 계속하기",
    className: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.2s2.7-6.2 6-6.2c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12s4.3 9.7 9.6 9.7c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
      </svg>
    ),
  },
};

export function SocialButtons({ providers, callbackURL = "/home" }: { providers: string[]; callbackURL?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const order = ["kakao", "naver", "google"].filter((p) => providers.includes(p));
  if (!order.length) return null;
  return (
    <div className="space-y-2">
      {order.map((p) => (
        <button
          key={p}
          type="button"
          disabled={!!busy}
          onClick={async () => {
            setBusy(p);
            await authClient.signIn.social({ provider: p as "google", callbackURL, newUserCallbackURL: "/onboarding" });
            setBusy(null);
          }}
          className={`flex h-11 w-full items-center justify-center gap-2 rounded-lg text-[15px] font-semibold transition ${META[p].className}`}
        >
          {META[p].icon}
          {busy === p ? "이동 중…" : META[p].label}
        </button>
      ))}
      <div className="flex items-center gap-3 py-2 text-xs text-slate-400">
        <div className="h-px flex-1 bg-slate-200" />
        또는
        <div className="h-px flex-1 bg-slate-200" />
      </div>
    </div>
  );
}
