import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { Navbar } from "@/components/Navbar";
import { requirePageSession } from "@/lib/auth-guards";

export default async function AdminDashboardPage() {
  const session = await requirePageSession(["admin"]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <AdminDashboardClient userName={session.name} />
      </main>
    </div>
  );
}
