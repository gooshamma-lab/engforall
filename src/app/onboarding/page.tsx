import type { Metadata } from "next";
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
              <AcademySetup userName={u.name} />
            </>
          )}
        </Card>
      </main>
    </div>
  );
}
