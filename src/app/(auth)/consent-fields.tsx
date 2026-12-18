"use client";

import Link from "next/link";
import { useState } from "react";
import { needsGuardianConsent } from "@/lib/consent";
import { Label, Select } from "@/components/ui";

export function BirthYearAndGuardian({ required = true }: { required?: boolean }) {
  const [year, setYear] = useState<number | null>(null);
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => thisYear - 8 - i);
  const needs = needsGuardianConsent(year);
  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="birthYear">출생연도</Label>
        <Select id="birthYear" name="birthYear" required={required} defaultValue="" onChange={(e) => setYear(Number(e.target.value) || null)}>
          <option value="" disabled>
            선택하세요
          </option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}년
            </option>
          ))}
        </Select>
      </div>
      {needs ? (
        <label className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <input type="checkbox" name="guardianConsent" value="1" required className="mt-0.5 h-4 w-4" />
          <span>
            만 14세 미만은 부모님(법정대리인)의 동의가 필요해요. <b>부모님께 개인정보 수집·이용에 대해 설명드리고 동의를 받았습니다.</b>
          </span>
        </label>
      ) : null}
    </div>
  );
}

export function TermsChecks() {
  const [all, setAll] = useState(false);
  const [t, setT] = useState({ terms: false, privacy: false, marketing: false });
  const sync = (n: typeof t) => {
    setT(n);
    setAll(n.terms && n.privacy && n.marketing);
  };
  return (
    <div className="space-y-2 rounded-lg border border-slate-200 p-3 text-sm">
      <label className="flex items-center gap-2 font-semibold text-slate-900">
        <input
          type="checkbox"
          checked={all}
          onChange={(e) => {
            const v = e.target.checked;
            setAll(v);
            setT({ terms: v, privacy: v, marketing: v });
          }}
          className="h-4 w-4"
        />
        전체 동의
      </label>
      <div className="h-px bg-slate-100" />
      <label className="flex items-center gap-2 text-slate-700">
        <input type="checkbox" name="terms" value="1" required checked={t.terms} onChange={(e) => sync({ ...t, terms: e.target.checked })} className="h-4 w-4" />
        <span>
          [필수] <Link href="/legal/terms" target="_blank" className="underline">이용약관</Link> 동의
        </span>
      </label>
      <label className="flex items-center gap-2 text-slate-700">
        <input type="checkbox" name="privacy" value="1" required checked={t.privacy} onChange={(e) => sync({ ...t, privacy: e.target.checked })} className="h-4 w-4" />
        <span>
          [필수] <Link href="/legal/privacy" target="_blank" className="underline">개인정보 수집·이용</Link> 동의
        </span>
      </label>
      <label className="flex items-center gap-2 text-slate-700">
        <input type="checkbox" name="marketing" value="1" checked={t.marketing} onChange={(e) => sync({ ...t, marketing: e.target.checked })} className="h-4 w-4" />
        [선택] 서비스 소식·이벤트 알림 수신
      </label>
    </div>
  );
}
