import Link from "next/link";
import { Logo } from "@/components/logo";

export default function LegalLayout({ children }: LayoutProps<"/legal">) {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-4 px-5">
          <Logo />
          <nav className="ml-auto flex gap-4 text-sm font-semibold text-slate-600">
            <Link href="/legal/terms" className="hover:text-slate-900">
              이용약관
            </Link>
            <Link href="/legal/privacy" className="hover:text-slate-900">
              개인정보처리방침
            </Link>
          </nav>
        </div>
      </header>
      <main className="legal mx-auto max-w-3xl px-5 py-10 text-[15px] leading-7 text-slate-700">{children}</main>
    </div>
  );
}
