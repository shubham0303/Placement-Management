import { Navbar } from "@/components/Navbar";
import { RecruiterDashboardClient } from "@/components/RecruiterDashboardClient";
import { requirePageSession } from "@/lib/auth-guards";

export default async function RecruiterDashboardPage() {
  const session = await requirePageSession(["recruiter"]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <RecruiterDashboardClient userName={session.name} />
      </main>
    </div>
  );
}
