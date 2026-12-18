import type { Metadata } from "next";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "비밀번호 찾기" };

export default function ForgotPage() {
  return <ForgotForm />;
}
