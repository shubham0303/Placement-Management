import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import type { RoleOverview } from "@/types";

const ROLES: RoleOverview[] = [
  {
    role: "student",
    title: "Student",
    description:
      "Manage academic profile, upload resume links, browse eligible drives, and track application status.",
    capabilities: [
      "Profile, CGPA & backlog tracking",
      "Automatic eligibility check & one-click apply",
      "Interview & offer status timeline",
    ],
  },
  {
    role: "admin",
    title: "Placement Officer (Admin)",
    description:
      "Oversee campus recruitment, verify companies, approve drives, and monitor placement analytics.",
    capabilities: [
      "Approve recruiters & job drives",
      "Search & filter student directory",
      "Department-wise placement analytics",
    ],
  },
  {
    role: "recruiter",
    title: "Company / Recruiter",
    description:
      "Post campus job drives with eligibility criteria, review applicants, and issue final offers.",
    capabilities: [
      "Publish job openings & CTC details",
      "Shortlist & review candidates",
      "Issue final placement offers",
    ],
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto flex max-w-5xl flex-col justify-center px-6 py-16">
        <div className="mb-10 space-y-4">
          <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-700 uppercase">
            Campus Recruitment Portal
          </span>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Placement Management System
          </h1>
          <p className="max-w-2xl text-lg text-slate-600">
            A full-stack campus placement platform built with Next.js,
            TypeScript, Tailwind CSS, and MongoDB connecting students,
            placement officers, and recruiters.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/register"
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Get Started
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Sign In
            </Link>
          </div>
        </div>

        <section className="grid gap-6 md:grid-cols-3">
          {ROLES.map((item) => (
            <div
              key={item.role}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {item.description}
                </p>
              </div>
              <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                {item.capabilities.map((cap) => (
                  <li key={cap} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
