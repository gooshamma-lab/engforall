import type { Metadata } from "next";
import { APP } from "@/lib/config";
import { Logo } from "@/components/logo";
import { SignOutButton } from "@/components/nav";

export const metadata: Metadata = { title: "이용이 제한된 학원" };

export default function SuspendedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div>
        <h1 className="text-xl font-bold text-slate-900">학원 이용이 잠시 멈춰 있어요</h1>
        <p className="mt-2 text-sm text-slate-600">
          운영 정책에 따라 이 학원의 이용이 제한되었어요. 문의는 {APP.supportEmail} 로 보내 주세요.
        </p>
      </div>
      <SignOutButton className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50" />
    </div>
  );
}
