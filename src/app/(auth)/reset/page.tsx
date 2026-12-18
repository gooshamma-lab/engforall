import type { Metadata } from "next";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "비밀번호 재설정" };

export default async function ResetPage({ searchParams }: PageProps<"/reset">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : null;
  const error = typeof sp.error === "string" ? sp.error : null;
  return <ResetForm token={token} invalid={!token || !!error} />;
}
