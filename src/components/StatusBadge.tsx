"use client";

const BADGE_STYLES: Record<string, string> = {
  // Approval / Drive / Placement / Application statuses
  approved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  open: "bg-emerald-100 text-emerald-800 border-emerald-200",
  placed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  selected: "bg-emerald-100 text-emerald-800 border-emerald-200",

  pending: "bg-amber-100 text-amber-800 border-amber-200",
  pending_approval: "bg-amber-100 text-amber-800 border-amber-200",
  shortlisted: "bg-sky-100 text-sky-800 border-sky-200",
  interview: "bg-indigo-100 text-indigo-800 border-indigo-200",

  applied: "bg-slate-100 text-slate-700 border-slate-200",
  unplaced: "bg-slate-100 text-slate-700 border-slate-200",
  closed: "bg-slate-200 text-slate-700 border-slate-300",
  opted_out: "bg-slate-200 text-slate-600 border-slate-300",

  rejected: "bg-red-100 text-red-700 border-red-200",
};

const LABEL_MAP: Record<string, string> = {
  pending_approval: "Pending Approval",
  opted_out: "Opted Out",
  full_time: "Full-Time",
  internship: "Internship",
};

export function StatusBadge({ value }: { value: string }) {
  const style =
    BADGE_STYLES[value] ?? "bg-slate-100 text-slate-700 border-slate-200";
  const label =
    LABEL_MAP[value] ??
    value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {label}
    </span>
  );
}
