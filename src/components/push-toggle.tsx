"use client";

import { useEffect, useState } from "react";
import { removePushSubscription, savePushSubscription, sendTestPush } from "@/server/account-actions";
import { cn } from "./ui";

function b64ToBytes(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

type State = "loading" | "unsupported" | "ios-install" | "off" | "on" | "denied" | "no-key";

/** 휴대폰 푸시 알림 켜기/끄기 */
export function PushToggle({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    (async () => {
      let next: State;
      if (!key) next = "no-key";
      else if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
        const standalone = window.matchMedia("(display-mode: standalone)").matches;
        next = ios && !standalone ? "ios-install" : "unsupported";
      } else if (Notification.permission === "denied") next = "denied";
      else {
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
        const sub = await reg.pushManager.getSubscription();
        next = sub ? "on" : "off";
        if (sub) savePushSubscription(JSON.parse(JSON.stringify(sub))).catch(() => null);
      }
      setState(next);
    })().catch(() => setState("unsupported"));
  }, [key]);

  async function turnOn() {
    setBusy(true);
    setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState(perm === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key!) });
      const r = await savePushSubscription(JSON.parse(JSON.stringify(sub)));
      setState(r.ok ? "on" : "off");
      if (!r.ok) setMsg("알림 등록에 실패했어요.");
    } catch {
      setMsg("이 브라우저에서는 알림을 켤 수 없어요.");
    } finally {
      setBusy(false);
    }
  }
  async function turnOff() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading" || state === "no-key" || (compact && (state === "on" || state === "unsupported"))) return null;

  const text: Record<Exclude<State, "loading" | "no-key">, string> = {
    unsupported: "이 브라우저는 휴대폰 알림을 지원하지 않아요.",
    "ios-install": "아이폰은 Safari 공유 버튼 → '홈 화면에 추가'로 앱을 설치하면 알림을 받을 수 있어요.",
    denied: "알림이 차단되어 있어요. 브라우저 설정에서 이 사이트의 알림을 허용해 주세요.",
    off: "숙제·채점 소식을 휴대폰 알림으로 받아 보세요.",
    on: "이 기기에서 휴대폰 알림을 받고 있어요.",
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm", state === "on" ? "border-green-200 bg-green-50 text-green-800" : "border-slate-200 bg-white text-slate-700")}>
      <span className="text-lg" aria-hidden>
        📲
      </span>
      <span className="min-w-0 flex-1">{msg ?? text[state]}</span>
      {state === "off" ? (
        <button type="button" disabled={busy} onClick={turnOn} className="rounded-lg bg-brand-600 px-3 py-1.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          알림 켜기
        </button>
      ) : null}
      {state === "on" ? (
        <>
          <button type="button" disabled={busy} onClick={() => sendTestPush()} className="rounded-lg border border-green-300 px-3 py-1.5 font-semibold hover:bg-green-100">
            테스트
          </button>
          <button type="button" disabled={busy} onClick={turnOff} className="rounded-lg px-2 py-1.5 font-semibold text-green-700 hover:underline">
            끄기
          </button>
        </>
      ) : null}
    </div>
  );
}
