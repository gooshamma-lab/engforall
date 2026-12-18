import { redirect } from "next/navigation";
import { getCurrentUser, homePathFor } from "@/lib/session";

export default async function HomeRedirect() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  redirect(homePathFor(u.role));
}
