"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import type {
  ApplicationDTO,
  ApplicationStatus,
  CompanyProfileDTO,
  JobDriveDTO,
  JobType,
} from "@/types";

type RecruiterTab = "drives" | "applicants" | "company";

export function RecruiterDashboardClient({ userName }: { userName: string }) {
  const [activeTab, setActiveTab] = useState<RecruiterTab>("drives");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [company, setCompany] = useState<CompanyProfileDTO | null>(null);
  const [drives, setDrives] = useState<JobDriveDTO[]>([]);
  const [selectedDriveId, setSelectedDriveId] = useState<string>("");
  const [applicants, setApplicants] = useState<ApplicationDTO[]>([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);

  // Company form
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [website, setWebsite] = useState("");
  const [companyLocation, setCompanyLocation] = useState("");
  const [description, setDescription] = useState("");
  const [hrName, setHrName] = useState(userName);
  const [hrEmail, setHrEmail] = useState("");
  const [savingCompany, setSavingCompany] = useState(false);

  // New drive form
  const [title, setTitle] = useState("");
  const [jobType, setJobType] = useState<JobType>("full_time");
  const [packageLpa, setPackageLpa] = useState("");
  const [driveLocation, setDriveLocation] = useState("");
  const [deadline, setDeadline] = useState("");
  const [minCgpa, setMinCgpa] = useState("7.0");
  const [maxBacklogs, setMaxBacklogs] = useState("0");
  const [allowedDepts, setAllowedDepts] = useState("CSE, IT, ECE");
  const [batchYear, setBatchYear] = useState("2026");
  const [driveDescription, setDriveDescription] = useState("");
  const [creatingDrive, setCreatingDrive] = useState(false);

  // Per-applicant review edits
  const [draftEdits, setDraftEdits] = useState<
    Record<string, { status: ApplicationStatus; remarks: string }>
  >({});
  const [savingAppId, setSavingAppId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [compRes, drivesRes] = await Promise.all([
        fetch("/api/recruiter/company"),
        fetch("/api/drives"),
      ]);
      const [compData, drivesData] = await Promise.all([
        compRes.json(),
        drivesRes.json(),
      ]);

      if (!compRes.ok) throw new Error(compData.error);
      if (!drivesRes.ok) throw new Error(drivesData.error);

      const loadedCompany =
        (compData.company as CompanyProfileDTO | null) ?? null;
      const loadedDrives = (drivesData.drives as JobDriveDTO[]) ?? [];

      setCompany(loadedCompany);
      setDrives(loadedDrives);

      if (loadedCompany) {
        setCompanyName(loadedCompany.companyName);
        setIndustry(loadedCompany.industry);
        setWebsite(loadedCompany.website);
        setCompanyLocation(loadedCompany.location);
        setDescription(loadedCompany.description);
        setHrName(loadedCompany.hrName);
        setHrEmail(loadedCompany.hrEmail);
      } else {
        setActiveTab("company");
      }

      if (loadedDrives.length > 0 && !selectedDriveId) {
        setSelectedDriveId(loadedDrives[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load recruiter portal."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedDriveId]);

  const loadApplicants = useCallback(async (driveId: string) => {
    if (!driveId) {
      setApplicants([]);
      return;
    }
    setLoadingApplicants(true);
    try {
      const res = await fetch(`/api/applications?driveId=${driveId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const list = (data.applications as ApplicationDTO[]) ?? [];
      setApplicants(list);

      const initialEdits: Record<
        string,
        { status: ApplicationStatus; remarks: string }
      > = {};
      for (const app of list) {
        initialEdits[app.id] = { status: app.status, remarks: app.remarks };
      }
      setDraftEdits(initialEdits);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load applicants."
      );
    } finally {
      setLoadingApplicants(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (activeTab === "applicants" && selectedDriveId) {
      void loadApplicants(selectedDriveId);
    }
  }, [activeTab, selectedDriveId, loadApplicants]);

  async function handleSaveCompany(e: FormEvent) {
    e.preventDefault();
    setSavingCompany(true);
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/recruiter/company", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          industry,
          website,
          location: companyLocation,
          description,
          hrName,
          hrEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setNotice("Company profile saved.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save company profile."
      );
    } finally {
      setSavingCompany(false);
    }
  }

  async function handleCreateDrive(e: FormEvent) {
    e.preventDefault();
    setCreatingDrive(true);
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/drives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          jobType,
          packageLpa: Number(packageLpa),
          location: driveLocation,
          applicationDeadline: deadline,
          description: driveDescription,
          eligibility: {
            minCgpa: Number(minCgpa),
            maxBacklogs: Number(maxBacklogs),
            allowedDepartments: allowedDepts,
            batchYear: Number(batchYear),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setTitle("");
      setPackageLpa("");
      setDriveLocation("");
      setDeadline("");
      setDriveDescription("");
      setNotice(
        "Job drive submitted! It will open for students once approved by the Placement Officer."
      );
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create job drive."
      );
    } finally {
      setCreatingDrive(false);
    }
  }

  async function handleCloseDrive(driveId: string) {
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/drives/${driveId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "closed" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setNotice("Drive marked as closed.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to close drive.");
    }
  }

  async function handleUpdateApplication(appId: string) {
    const draft = draftEdits[appId];
    if (!draft) return;

    setSavingAppId(appId);
    setError("");
    setNotice("");

    try {
      const res = await fetch(`/api/applications/${appId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setNotice("Applicant status updated.");
      await loadApplicants(selectedDriveId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update applicant."
      );
    } finally {
      setSavingAppId(null);
    }
  }

  const totalApplicants = drives.reduce((sum, d) => sum + d.applicantCount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700 uppercase">
            Recruiter Portal
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            {company ? company.companyName : `Welcome, ${userName}`}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {company
              ? `${company.industry} • ${company.location}`
              : "Set up your Company Profile so the Placement Officer can verify your organization."}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
            <div className="text-xs text-slate-500">Company Status</div>
            <div className="mt-1">
              <StatusBadge value={company?.approvalStatus ?? "pending"} />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
            <div className="text-xs text-slate-500">My Drives</div>
            <div className="mt-0.5 text-xl font-bold text-slate-900">
              {drives.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
            <div className="text-xs text-slate-500">Applicants</div>
            <div className="mt-0.5 text-xl font-bold text-slate-900">
              {totalApplicants}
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
            { id: "applicants", label: "Review Applicants" },
            {
              id: "company",
              label: company ? "Company Profile" : "Setup Company *",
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
          Loading recruiter workspace...
        </div>
      ) : (
        <>
          {activeTab === "drives" && (
            <div className="grid gap-6 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <form
                  onSubmit={handleCreateDrive}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <h2 className="text-lg font-semibold text-slate-900">
                    Post New Job Drive
                  </h2>
                  {company?.approvalStatus !== "approved" && (
                    <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                      Your company must be approved by the Placement Officer
                      before posting drives.
                    </p>
                  )}

                  <div className="mt-4 space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Role Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Software Engineer (SDE-1)"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Job Type
                        </label>
                        <select
                          value={jobType}
                          onChange={(e) =>
                            setJobType(e.target.value as JobType)
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          <option value="full_time">Full-Time</option>
                          <option value="internship">Internship</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Package (LPA) *
                        </label>
                        <input
                          type="number"
                          required
                          step="0.1"
                          min={0}
                          value={packageLpa}
                          onChange={(e) => setPackageLpa(e.target.value)}
                          placeholder="12.5"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Location *
                        </label>
                        <input
                          type="text"
                          required
                          value={driveLocation}
                          onChange={(e) => setDriveLocation(e.target.value)}
                          placeholder="Bengaluru / Hybrid"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Deadline *
                        </label>
                        <input
                          type="date"
                          required
                          value={deadline}
                          onChange={(e) => setDeadline(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Min CGPA
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          max={10}
                          value={minCgpa}
                          onChange={(e) => setMinCgpa(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Max Backlogs
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={maxBacklogs}
                          onChange={(e) => setMaxBacklogs(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Batch Year
                        </label>
                        <input
                          type="number"
                          min={2000}
                          max={2100}
                          value={batchYear}
                          onChange={(e) => setBatchYear(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Allowed Departments (blank = all)
                      </label>
                      <input
                        type="text"
                        value={allowedDepts}
                        onChange={(e) => setAllowedDepts(e.target.value)}
                        placeholder="CSE, IT, ECE"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Job Description *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={driveDescription}
                        onChange={(e) => setDriveDescription(e.target.value)}
                        placeholder="Role responsibilities, hiring rounds, and required skills..."
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={
                        creatingDrive || company?.approvalStatus !== "approved"
                      }
                      className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {creatingDrive ? "Posting..." : "Submit Drive for Approval"}
                    </button>
                  </div>
                </form>
              </div>

              <div className="space-y-4 lg:col-span-3">
                <h2 className="text-lg font-semibold text-slate-900">
                  Your Published Drives
                </h2>
                {drives.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                    No job drives created yet.
                  </div>
                ) : (
                  drives.map((drive) => (
                    <div
                      key={drive.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-semibold text-slate-900">
                            {drive.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {drive.packageLpa} LPA • {drive.location} • Deadline{" "}
                            {new Date(
                              drive.applicationDeadline
                            ).toLocaleDateString()}
                          </p>
                        </div>
                        <StatusBadge value={drive.status} />
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                        <span className="text-xs font-medium text-slate-600">
                          {drive.applicantCount} applicant(s) • Min CGPA{" "}
                          {drive.eligibility.minCgpa}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDriveId(drive.id);
                              setActiveTab("applicants");
                            }}
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            View Applicants
                          </button>
                          {drive.status === "open" && (
                            <button
                              type="button"
                              onClick={() => handleCloseDrive(drive.id)}
                              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Close Drive
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "applicants" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-900">
                  Applicant Shortlisting & Offers
                </h2>
                {drives.length > 0 && (
                  <select
                    value={selectedDriveId}
                    onChange={(e) => setSelectedDriveId(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {drives.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title} ({d.applicantCount})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {loadingApplicants ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  Loading applicants...
                </div>
              ) : applicants.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                  No applications received for the selected drive yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {applicants.map((app) => {
                    const draft = draftEdits[app.id] ?? {
                      status: app.status,
                      remarks: app.remarks,
                    };
                    return (
                      <div
                        key={app.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-semibold text-slate-900">
                              {app.studentSnapshot.name}
                            </h3>
                            <StatusBadge value={app.status} />
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            {app.studentSnapshot.rollNumber} •{" "}
                            {app.studentSnapshot.department} • CGPA{" "}
                            {app.studentSnapshot.cgpa}
                          </p>
                          {app.studentSnapshot.resumeUrl && (
                            <a
                              href={app.studentSnapshot.resumeUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-block text-xs font-medium text-indigo-600 hover:underline"
                            >
                              View Resume ↗
                            </a>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setDraftEdits((prev) => ({
                                ...prev,
                                [app.id]: {
                                  ...draft,
                                  status: e.target.value as ApplicationStatus,
                                },
                              }))
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                          >
                            <option value="applied">Applied</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="interview">Interview</option>
                            <option value="selected">Selected (Offer)</option>
                            <option value="rejected">Rejected</option>
                          </select>

                          <input
                            type="text"
                            value={draft.remarks}
                            onChange={(e) =>
                              setDraftEdits((prev) => ({
                                ...prev,
                                [app.id]: {
                                  ...draft,
                                  remarks: e.target.value,
                                },
                              }))
                            }
                            placeholder="Interview round / feedback..."
                            className="w-56 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                          />

                          <button
                            type="button"
                            onClick={() => handleUpdateApplication(app.id)}
                            disabled={savingAppId === app.id}
                            className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                          >
                            {savingAppId === app.id ? "Saving..." : "Update"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === "company" && (
            <form
              onSubmit={handleSaveCompany}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-slate-900">
                Company Profile
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Provide your organization and HR contact details for Placement
                Cell verification.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Acme Technologies"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Industry *
                  </label>
                  <input
                    type="text"
                    required
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="Software & Cloud"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Headquarters / Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={companyLocation}
                    onChange={(e) => setCompanyLocation(e.target.value)}
                    placeholder="Bengaluru, India"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Website (https://...)
                  </label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://acme.example.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    HR Contact Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={hrName}
                    onChange={(e) => setHrName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    HR Contact Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={hrEmail}
                    onChange={(e) => setHrEmail(e.target.value)}
                    placeholder="hr@acme.example.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">
                    About Company
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief overview of your company and engineering culture..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="submit"
                  disabled={savingCompany}
                  className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingCompany ? "Saving..." : "Save Company Profile"}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
