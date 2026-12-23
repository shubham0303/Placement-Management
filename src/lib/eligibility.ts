export interface EligibilityStudentInput {
  department: string;
  batchYear: number;
  cgpa: number;
  activeBacklogs: number;
  placementStatus: "unplaced" | "placed" | "opted_out";
}

export interface EligibilityDriveInput {
  status: "pending_approval" | "open" | "closed";
  applicationDeadline: Date | string;
  eligibility: {
    minCgpa: number;
    maxBacklogs: number;
    allowedDepartments: string[];
    batchYear: number;
  };
}

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
}

/**
 * Evaluates whether a student satisfies all eligibility criteria for a job drive.
 */
export function evaluateEligibility(
  student: EligibilityStudentInput,
  drive: EligibilityDriveInput,
  now: Date = new Date()
): EligibilityResult {
  const reasons: string[] = [];

  if (drive.status !== "open") {
    reasons.push("This drive is not currently open for applications.");
  }

  const deadline = new Date(drive.applicationDeadline);
  if (Number.isNaN(deadline.getTime()) || deadline < now) {
    reasons.push("The application deadline has passed.");
  }

  if (student.placementStatus === "opted_out") {
    reasons.push("You have opted out of campus placements.");
  }

  if (student.batchYear !== drive.eligibility.batchYear) {
    reasons.push(
      `Requires batch ${drive.eligibility.batchYear} (your batch: ${student.batchYear}).`
    );
  }

  if (student.cgpa < drive.eligibility.minCgpa) {
    reasons.push(
      `Minimum CGPA required is ${drive.eligibility.minCgpa} (yours: ${student.cgpa}).`
    );
  }

  if (student.activeBacklogs > drive.eligibility.maxBacklogs) {
    reasons.push(
      `Maximum ${drive.eligibility.maxBacklogs} active backlog(s) allowed (yours: ${student.activeBacklogs}).`
    );
  }

  const allowedDepts = drive.eligibility.allowedDepartments.map((d) =>
    d.trim().toUpperCase()
  );
  if (
    allowedDepts.length > 0 &&
    !allowedDepts.includes(student.department.trim().toUpperCase())
  ) {
    reasons.push(`Restricted to departments: ${allowedDepts.join(", ")}.`);
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}
