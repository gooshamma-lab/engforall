import type { Metadata } from "next";
import { enabledSocialProviders } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "로그인" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  return (
    <LoginForm
      providers={enabledSocialProviders}
      initialTab={sp.tab === "student" ? "student" : "email"}
      error={typeof sp.error === "string" ? sp.error : undefined}
    />
  );
}
