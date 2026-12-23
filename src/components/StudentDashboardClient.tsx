"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import type {
  ApplicationDTO,
  JobDriveDTO,
  PlacementStatus,
  StudentProfileDTO,
} from "@/types";

type StudentTab = "drives" | "applications" | "profile";

export function StudentDashboardClient({ userName }: { userName: string }) {
  const [activeTab, setActiveTab] = useState<StudentTab>("drives");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [profile, setProfile] = useState<StudentProfileDTO | null>(null);
  const [drives, setDrives] = useState<JobDriveDTO[]>([]);
  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [applyingDriveId, setApplyingDriveId] = useState<string | null>(null);

  // Profile form state
  const [rollNumber, setRollNumber] = useState("");
  const [department, setDepartment] = useState("CSE");
  const [batchYear, setBatchYear] = useState("2026");
  const [cgpa, setCgpa] = useState("");
  const [activeBacklogs, setActiveBacklogs] = useState("0");
  const [skillsText, setSkillsText] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [placementStatus, setPlacementStatus] =
    useState<PlacementStatus>("unplaced");
  const [savingProfile, setSavingProfile] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [profileRes, drivesRes, appsRes] = await Promise.all([
        fetch("/api/student/profile"),
        fetch("/api/drives"),
        fetch("/api/applications"),
      ]);

      const [profileData, drivesData, appsData] = await Promise.all([
        profileRes.json(),
        drivesRes.json(),
        appsRes.json(),
      ]);

      if (!profileRes.ok) throw new Error(profileData.error);
      if (!drivesRes.ok) throw new Error(drivesData.error);
      if (!appsRes.ok) throw new Error(appsData.error);

      const loadedProfile =
        (profileData.profile as StudentProfileDTO | null) ?? null;
      setProfile(loadedProfile);
      setDrives((drivesData.drives as JobDriveDTO[]) ?? []);
      setApplications((appsData.applications as ApplicationDTO[]) ?? []);

      if (loadedProfile) {
        setRollNumber(loadedProfile.rollNumber);
        setDepartment(loadedProfile.department);
        setBatchYear(String(loadedProfile.batchYear));
        setCgpa(String(loadedProfile.cgpa));
        setActiveBacklogs(String(loadedProfile.activeBacklogs));
        setSkillsText(loadedProfile.skills.join(", "));
        setResumeUrl(loadedProfile.resumeUrl);
        setPhone(loadedProfile.phone);
        setPlacementStatus(loadedProfile.placementStatus);
      } else {
        setActiveTab("profile");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load student data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/student/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber,
          department,
          batchYear: Number(batchYear),
          cgpa: Number(cgpa),
          activeBacklogs: Number(activeBacklogs),
          skills: skillsText,
          resumeUrl,
          phone,
          placementStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to save profile.");
      }

      setNotice("Academic profile saved successfully.");
      await loadData();
      setActiveTab("drives");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Profile save failed.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleApply(driveId: string) {
    setApplyingDriveId(driveId);
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driveId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Could not submit application.");
      }

      setNotice("Application submitted successfully.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Application failed.");
    } finally {
      setApplyingDriveId(null);
    }
  }

  const eligibleCount = drives.filter((d) => d.eligible).length;
  const visibleDrives = onlyEligible
    ? drives.filter((d) => d.eligible || d.myApplication)
    : drives;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 uppercase">
            Student Portal
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Welcome, {userName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {profile
              ? `${profile.rollNumber} • ${profile.department} (${profile.batchYear}) • CGPA ${profile.cgpa}`
              : "Complete your academic profile to unlock eligibility matching and one-click drive applications."}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
            <div className="text-xs text-slate-500">Status</div>
            <div className="mt-1">
              <StatusBadge value={profile?.placementStatus ?? "unplaced"} />
            </div>
            {profile?.placedCompanyName && (
              <div className="mt-1 text-xs font-medium text-emerald-700">
                {profile.placedCompanyName}
              </div>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
            <div className="text-xs text-slate-500">Eligible Drives</div>
            <div className="mt-0.5 text-xl font-bold text-slate-900">
              {eligibleCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
            <div className="text-xs text-slate-500">Applications</div>
            <div className="mt-0.5 text-xl font-bold text-slate-900">
              {applications.length}
            </div>
          </div>
        </div>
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
            { id: "drives", label: `Job Drives (${drives.length})` },
            {
              id: "applications",
              label: `My Applications (${applications.length})`,
            },
            {
              id: "profile",
              label: profile ? "Academic Profile" : "Complete Profile *",
            },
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

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading student workspace...
        </div>
      ) : (
        <>
          {activeTab === "drives" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">
                  Campus Placement Drives
                </h2>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={onlyEligible}
                    onChange={(e) => setOnlyEligible(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Show eligible only
                </label>
              </div>

              {visibleDrives.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                  No open job drives match your current filter yet.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {visibleDrives.map((drive) => (
                    <div
                      key={drive.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold tracking-wide text-indigo-600 uppercase">
                              {drive.companyName}
                            </p>
                            <h3 className="mt-1 text-lg font-semibold text-slate-900">
                              {drive.title}
                            </h3>
                          </div>
                          <StatusBadge value={drive.jobType} />
                        </div>

                        <p className="mt-2 line-clamp-3 text-sm text-slate-600">
                          {drive.description}
                        </p>

                        <dl className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                          <div>
                            <dt className="text-slate-500">Package</dt>
                            <dd className="font-semibold">
                              {drive.packageLpa} LPA
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">Location</dt>
                            <dd className="font-semibold">{drive.location}</dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">Min CGPA / Batch</dt>
                            <dd className="font-semibold">
                              {drive.eligibility.minCgpa} /{" "}
                              {drive.eligibility.batchYear}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">Deadline</dt>
                            <dd className="font-semibold">
                              {new Date(
                                drive.applicationDeadline
                              ).toLocaleDateString()}
                            </dd>
                          </div>
                        </dl>

                        {drive.eligibility.allowedDepartments.length > 0 && (
                          <p className="mt-2 text-xs text-slate-500">
                            Departments:{" "}
                            {drive.eligibility.allowedDepartments.join(", ")}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 border-t border-slate-100 pt-4">
                        {drive.myApplication ? (
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-600">
                              Applied on{" "}
                              {new Date(
                                drive.myApplication.appliedAt
                              ).toLocaleDateString()}
                            </span>
                            <StatusBadge value={drive.myApplication.status} />
                          </div>
                        ) : drive.eligible ? (
                          <button
                            type="button"
                            onClick={() => handleApply(drive.id)}
                            disabled={applyingDriveId === drive.id}
                            className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                          >
                            {applyingDriveId === drive.id
                              ? "Submitting..."
                              : "Apply Now"}
                          </button>
                        ) : (
                          <div className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">
                            <p className="font-semibold">Not eligible:</p>
                            <ul className="mt-1 list-disc pl-4">
                              {(drive.ineligibilityReasons ?? []).map((r) => (
                                <li key={r}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "applications" && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Application Tracker
              </h2>
              {applications.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                  You have not applied to any job drives yet.
                </div>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="divide-y divide-slate-100">
                    {applications.map((app) => (
                      <div
                        key={app.id}
                        className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-xs font-semibold text-indigo-600 uppercase">
                            {app.driveSummary?.companyName ?? "Company"}
                          </p>
                          <h3 className="text-base font-semibold text-slate-900">
                            {app.driveSummary?.title ?? "Job Drive"}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            {app.driveSummary
                              ? `${app.driveSummary.packageLpa} LPA • ${app.driveSummary.location} • `
                              : ""}
                            Applied{" "}
                            {new Date(app.appliedAt).toLocaleDateString()}
                          </p>
                          {app.remarks && (
                            <p className="mt-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
                              <span className="font-semibold">Remarks:</span>{" "}
                              {app.remarks}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0">
                          <StatusBadge value={app.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "profile" && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-slate-900">
                Academic & Placement Profile
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Keep your CGPA, backlog count, and resume URL accurate for
                eligibility checks.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Roll Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="22CS101"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Department *
                  </label>
                  <input
                    type="text"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="CSE / ECE / IT / MECH"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Graduation Batch Year *
                  </label>
                  <input
                    type="number"
                    required
                    min={2000}
                    max={2100}
                    value={batchYear}
                    onChange={(e) => setBatchYear(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    CGPA (0 - 10) *
                  </label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    min={0}
                    max={10}
                    value={cgpa}
                    onChange={(e) => setCgpa(e.target.value)}
                    placeholder="8.45"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Active Backlogs *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={50}
                    value={activeBacklogs}
                    onChange={(e) => setActiveBacklogs(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="TypeScript, React, Node.js, MongoDB, SQL"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Resume Link (https://...)
                  </label>
                  <input
                    type="url"
                    value={resumeUrl}
                    onChange={(e) => setResumeUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {profile?.placementStatus !== "placed" && (
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700">
                      Placement Participation
                    </label>
                    <select
                      value={placementStatus}
                      onChange={(e) =>
                        setPlacementStatus(e.target.value as PlacementStatus)
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="unplaced">
                        Active — Looking for campus placement
                      </option>
                      <option value="opted_out">
                        Opted Out — Higher studies / off-campus
                      </option>
                    </select>
                  </div>
                )}
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingProfile ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
