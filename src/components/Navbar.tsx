import Link from "next/link";
import { getRoleDashboardPath, getSessionFromCookies } from "@/lib/auth";
import { LogoutButton } from "./LogoutButton";

const ROLE_LABELS = {
  student: "Student",
  recruiter: "Recruiter",
  admin: "Placement Officer",
} as const;

export async function Navbar() {
  const session = await getSessionFromCookies();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-slate-900"
        >
          Placement<span className="text-indigo-600">Portal</span>
        </Link>

        <nav className="flex items-center gap-3">
          {session ? (
            <>
              <span className="hidden rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 sm:inline-block">
                {session.name} ({ROLE_LABELS[session.role]})
              </span>
              <Link
                href={getRoleDashboardPath(session.role)}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700"
              >
                Dashboard
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
