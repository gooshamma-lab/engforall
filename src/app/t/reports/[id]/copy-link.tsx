"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="mt-3 flex gap-2">
      <input readOnly value={url} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 font-mono text-xs text-slate-700" onFocus={(e) => e.target.select()} />
      <Button
        type="button"
        variant="secondary"
        onClick={async () => {
          try {
            if (navigator.share && /Mobi/.test(navigator.userAgent)) await navigator.share({ title: "학습 리포트", url });
            else await navigator.clipboard.writeText(url);
            setDone(true);
            setTimeout(() => setDone(false), 2000);
          } catch {
            /* 취소 */
          }
        }}
      >
        {done ? "복사됨 ✓" : "링크 복사"}
      </Button>
    </div>
  );
}
