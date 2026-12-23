import { Navbar } from "@/components/Navbar";
import { StudentDashboardClient } from "@/components/StudentDashboardClient";
import { requirePageSession } from "@/lib/auth-guards";

export default async function StudentDashboardPage() {
  const session = await requirePageSession(["student"]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <StudentDashboardClient userName={session.name} />
      </main>
    </div>
  );
}
