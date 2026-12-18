import type { Metadata } from "next";
import { enabledSocialProviders } from "@/lib/auth";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "회원가입" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const sp = await searchParams;
  const role = sp.role === "student" ? "student" : sp.role === "teacher" ? "teacher" : null;
  return <SignupForm providers={enabledSocialProviders} initialRole={role} />;
}
