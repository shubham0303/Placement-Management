import { redirect } from "next/navigation";
import { getRoleDashboardPath, getSessionFromCookies } from "@/lib/auth";

export default async function DashboardIndexPage() {
  const session = await getSessionFromCookies();
  if (!session) {
    redirect("/login");
  }

  redirect(getRoleDashboardPath(session.role));
}
