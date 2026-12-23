export type UserRole = "student" | "admin" | "recruiter";

export interface RoleOverview {
  role: UserRole;
  title: string;
  description: string;
  capabilities: string[];
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type PlacementStatus = "unplaced" | "placed" | "opted_out";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type JobType = "full_time" | "internship";
export type DriveStatus = "pending_approval" | "open" | "closed";
export type ApplicationStatus =
  | "applied"
  | "shortlisted"
  | "interview"
  | "selected"
  | "rejected";

export interface StudentProfileDTO {
  id: string;
  userId: string;
  rollNumber: string;
  department: string;
  batchYear: number;
  cgpa: number;
  activeBacklogs: number;
  skills: string[];
  resumeUrl: string;
  phone: string;
  placementStatus: PlacementStatus;
  placedCompanyName: string;
}

export interface CompanyProfileDTO {
  id: string;
  userId: string;
  companyName: string;
  industry: string;
  website: string;
  location: string;
  description: string;
  hrName: string;
  hrEmail: string;
  approvalStatus: ApprovalStatus;
}

export interface JobDriveDTO {
  id: string;
  companyId: string;
  recruiterId: string;
  companyName: string;
  title: string;
  description: string;
  jobType: JobType;
  packageLpa: number;
  location: string;
  eligibility: {
    minCgpa: number;
    maxBacklogs: number;
    allowedDepartments: string[];
    batchYear: number;
  };
  applicationDeadline: string;
  status: DriveStatus;
  applicantCount: number;
  createdAt: string;
  eligible?: boolean;
  ineligibilityReasons?: string[];
  myApplication?: {
    id: string;
    status: ApplicationStatus;
    appliedAt: string;
  } | null;
}

export interface ApplicationDTO {
  id: string;
  driveId: string;
  studentId: string;
  userId: string;
  studentSnapshot: {
    name: string;
    rollNumber: string;
    department: string;
    cgpa: number;
    resumeUrl?: string;
  };
  driveSummary?: {
    title: string;
    companyName: string;
    packageLpa: number;
    jobType: JobType;
    location: string;
    status: DriveStatus;
  };
  status: ApplicationStatus;
  remarks: string;
  appliedAt: string;
}
