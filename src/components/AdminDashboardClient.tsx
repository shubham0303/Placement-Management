"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import type {
  ApprovalStatus,
  CompanyProfileDTO,
  DriveStatus,
  JobDriveDTO,
  PlacementStatus,
} from "@/types";

interface AdminStats {
  totalStudents: number;
  placedStudents: number;
  optedOutStudents: number;
  placementRate: number;
  totalCompanies: number;
  pendingCompanies: number;
  approvedCompanies: number;
  totalDrives: number;
  openDrives: number;
  pendingDrives: number;
  totalApplications: number;
  totalOffers: number;
  averagePackageLpa: number;
  highestPackageLpa: number;
}

interface DepartmentStat {
  department: string;
  total: number;
  placed: number;
}

interface AdminStudentRow {
  id: string;
  name: string;
  email: string;
  rollNumber: string;
  department: string;
  batchYear: number;
  cgpa: number;
  activeBacklogs: number;
  placementStatus: PlacementStatus;
  placedCompanyName: string;
  resumeUrl: string;
}

type AdminTab = "overview" | "companies" | "drives" | "students";

export function AdminDashboardClient({ userName }: { userName: string }) {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [deptStats, setDeptStats] = useState<DepartmentStat[]>([]);
  const [companies, setCompanies] = useState<CompanyProfileDTO[]>([]);
  const [drives, setDrives] = useState<JobDriveDTO[]>([]);
  const [students, setStudents] = useState<AdminStudentRow[]>([]);

  // Student filters
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load dashboard.");

      setStats(data.stats);
      setDeptStats(data.departmentBreakdown ?? []);
      setCompanies(data.companies ?? []);
      setDrives(data.drives ?? []);
      setStudents(data.students ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin overview."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handleCompanyApproval(
    companyId: string,
    approvalStatus: ApprovalStatus
  ) {
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/companies/${companyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approvalStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setNotice(`Company marked as ${approvalStatus}.`);
      await loadOverview();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update company."
      );
    }
  }

  async function handleDriveStatus(driveId: string, status: DriveStatus) {
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/drives/${driveId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setNotice(`Drive status updated to ${status}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update drive.");
    }
  }

  const departments = Array.from(new Set(students.map((s) => s.department)));
  const filteredStudents = students.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.rollNumber.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q);
    const matchesDept = deptFilter === "ALL" || s.department === deptFilter;
    const matchesStatus =
      statusFilter === "ALL" || s.placementStatus === statusFilter;
    return matchesQuery && matchesDept && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 uppercase">
          Placement Officer (Admin) Portal
        </span>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Campus Placement Control Center — {userName}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Approve recruiting partners, publish campus drives, and monitor
          real-time placement statistics.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            { id: "overview", label: "Analytics Overview" },
            {
              id: "companies",
              label: `Companies (${companies.length})${
                stats?.pendingCompanies
                  ? ` • ${stats.pendingCompanies} Pending`
                  : ""
              }`,
            },
            {
              id: "drives",
              label: `Job Drives (${drives.length})${
                stats?.pendingDrives ? ` • ${stats.pendingDrives} Pending` : ""
              }`,
            },
            { id: "students", label: `Students (${students.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === tab.id
                ? "bg-indigo-600 text-white"
                : "bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading || !stats ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading placement analytics...
        </div>
      ) : (
        <>
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-xs font-medium text-slate-500 uppercase">
                    Placement Rate
                  </p>
                  <p className="mt-2 text-3xl font-bold text-emerald-600">
                    {stats.placementRate}%
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {stats.placedStudents} placed of{" "}
                    {Math.max(stats.totalStudents - stats.optedOutStudents, 0)}{" "}
                    participating
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-xs font-medium text-slate-500 uppercase">
                    Average / Highest CTC
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {stats.averagePackageLpa} LPA
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Highest: {stats.highestPackageLpa} LPA ({stats.totalOffers}{" "}
                    offers)
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-xs font-medium text-slate-500 uppercase">
                    Recruiting Partners
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {stats.approvedCompanies}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {stats.pendingCompanies} awaiting approval
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-xs font-medium text-slate-500 uppercase">
                    Active Drives
                  </p>
                  <p className="mt-2 text-3xl font-bold text-indigo-600">
                    {stats.openDrives}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {stats.pendingDrives} pending • {stats.totalApplications}{" "}
                    applications
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">
                  Department-Wise Placement Progress
                </h2>
                {deptStats.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    No student profiles registered yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-4">
                    {deptStats.map((d) => {
                      const pct =
                        d.total > 0 ? Math.round((d.placed / d.total) * 100) : 0;
                      return (
                        <div key={d.department}>
                          <div className="flex justify-between text-sm">
                            <span className="font-semibold text-slate-800">
                              {d.department}
                            </span>
                            <span className="text-slate-600">
                              {d.placed} / {d.total} placed ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-indigo-600"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "companies" && (
            <div className="space-y-3">
              {companies.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                  No companies have registered yet.
                </div>
              ) : (
                companies.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-900">
                          {c.companyName}
                        </h3>
                        <StatusBadge value={c.approvalStatus} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {c.industry} • {c.location} • HR: {c.hrName} (
                        {c.hrEmail})
                      </p>
                      {c.website && (
                        <a
                          href={c.website}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-block text-xs font-medium text-indigo-600 hover:underline"
                        >
                          {c.website} ↗
                        </a>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {c.approvalStatus !== "approved" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCompanyApproval(c.id, "approved")
                          }
                          className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Approve
                        </button>
                      )}
                      {c.approvalStatus !== "rejected" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCompanyApproval(c.id, "rejected")
                          }
                          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "drives" && (
            <div className="space-y-3">
              {drives.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                  No job drives submitted yet.
                </div>
              ) : (
                drives.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-900">
                          {d.companyName} — {d.title}
                        </h3>
                        <StatusBadge value={d.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {d.packageLpa} LPA • {d.location} • Min CGPA{" "}
                        {d.eligibility.minCgpa} • Batch{" "}
                        {d.eligibility.batchYear} • {d.applicantCount}{" "}
                        applicant(s)
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {d.status !== "open" && (
                        <button
                          type="button"
                          onClick={() => handleDriveStatus(d.id, "open")}
                          className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Approve & Open
                        </button>
                      )}
                      {d.status !== "closed" && (
                        <button
                          type="button"
                          onClick={() => handleDriveStatus(d.id, "closed")}
                          className="rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Close
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "students" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, roll number, or email..."
                  className="min-w-64 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="unplaced">Unplaced</option>
                  <option value="placed">Placed</option>
                  <option value="opted_out">Opted Out</option>
                </select>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600 uppercase">
                    <tr>
                      <th className="px-4 py-3">Roll No</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Dept / Batch</th>
                      <th className="px-4 py-3">CGPA</th>
                      <th className="px-4 py-3">Backlogs</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-6 text-center text-slate-500"
                        >
                          No matching students found.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {s.rollNumber}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">
                              {s.name}
                            </div>
                            <div className="text-xs text-slate-500">
                              {s.email}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {s.department} ({s.batchYear})
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {s.cgpa}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {s.activeBacklogs}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge value={s.placementStatus} />
                            {s.placedCompanyName && (
                              <div className="mt-1 text-xs text-emerald-700">
                                {s.placedCompanyName}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
