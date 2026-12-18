import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { academyMembers } from "@/db/schema";
import { requireUser, homePathFor } from "@/lib/session";
import { Logo } from "@/components/logo";
import { Card } from "@/components/ui";
import { RolePicker, AcademySetup } from "./forms";

export const metadata: Metadata = { title: "시작하기" };

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const u = await requireUser();
  const sp = await searchParams;

  if (u.role === "teacher" || u.role === "admin") {
    const m = await db.query.academyMembers.findFirst({
      where: and(eq(academyMembers.userId, u.id), inArray(academyMembers.role, ["owner", "teacher"])),
    });
    if (m) redirect(homePathFor(u.role === "admin" ? "teacher" : u.role));
  } else if (u.role !== "pending") {
    redirect(homePathFor(u.role));
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <header className="mx-auto flex h-16 max-w-5xl items-center px-5">
        <Logo />
      </header>
      <main className="flex justify-center px-4 pb-16 pt-4">
        <Card className="w-full max-w-[520px] p-6 md:p-8">
          {u.role === "pending" ? (
            <>
              <h1 className="text-2xl font-bold text-slate-900">{u.name}님, 환영해요!</h1>
              <p className="mt-1 text-sm text-slate-500">어떻게 사용하실지 알려주세요.</p>
              <RolePicker initialRole={sp.role === "student" ? "student" : sp.role === "teacher" ? "teacher" : null} />
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-slate-900">수업 공간 만들기</h1>
              <p className="mt-1 text-sm text-slate-500">학원을 새로 만들거나, 원장님께 받은 코드로 참여하세요.</p>
              {u.role === "admin" ? (
                <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
                  운영자 계정이에요.{" "}
                  <Link href="/admin" className="font-semibold underline underline-offset-2">
                    운영자 화면으로 가기 →
                  </Link>
                  <span className="mt-0.5 block text-xs text-amber-800/80">선생님 기능도 쓰려면 아래에서 학원을 만드세요.</span>
                </p>
              ) : null}
              <AcademySetup userName={u.name} />
            </>
          )}
        </Card>
      </main>
    </div>
  );
}
