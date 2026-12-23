import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth-guards";
import { evaluateEligibility } from "@/lib/eligibility";
import { connectToDatabase } from "@/lib/mongodb";
import { parseBoundedNumber, parseStringList } from "@/lib/validation";
import {
  Application,
  CompanyProfile,
  JobDrive,
  StudentProfile,
  type IJobDrive,
} from "@/models";
import type { DriveStatus, JobType } from "@/types";

function serializeDrive(doc: IJobDrive) {
  return {
    id: doc._id.toString(),
    companyId: doc.companyId.toString(),
    recruiterId: doc.recruiterId.toString(),
    companyName: doc.companyName,
    title: doc.title,
    description: doc.description,
    jobType: doc.jobType,
    packageLpa: doc.packageLpa,
    location: doc.location,
    eligibility: {
      minCgpa: doc.eligibility.minCgpa,
      maxBacklogs: doc.eligibility.maxBacklogs,
      allowedDepartments: doc.eligibility.allowedDepartments ?? [],
      batchYear: doc.eligibility.batchYear,
    },
    applicationDeadline: doc.applicationDeadline.toISOString(),
    status: doc.status,
    applicantCount: doc.applicantCount,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectToDatabase();
    const { role, userId } = auth.session;

    if (role === "recruiter") {
      const drives = await JobDrive.find({ recruiterId: userId }).sort({
        createdAt: -1,
      });
      return NextResponse.json({ drives: drives.map(serializeDrive) });
    }

    if (role === "admin") {
      const statusParam = request.nextUrl.searchParams.get("status");
      const filter: Partial<{ status: DriveStatus }> = {};
      if (
        statusParam === "pending_approval" ||
        statusParam === "open" ||
        statusParam === "closed"
      ) {
        filter.status = statusParam;
      }
      const drives = await JobDrive.find(filter).sort({ createdAt: -1 });
      return NextResponse.json({ drives: drives.map(serializeDrive) });
    }

    // Student view: open drives + drives they already applied to
    const [studentProfile, myApplications] = await Promise.all([
      StudentProfile.findOne({ userId }),
      Application.find({ userId }),
    ]);

    const appByDriveId = new Map(
      myApplications.map((app) => [
        app.driveId.toString(),
        {
          id: app._id.toString(),
          status: app.status,
          appliedAt: app.appliedAt.toISOString(),
        },
      ])
    );

    const appliedDriveIds = myApplications.map((app) => app.driveId);
    const drives = await JobDrive.find({
      $or: [{ status: "open" }, { _id: { $in: appliedDriveIds } }],
    }).sort({ applicationDeadline: 1, createdAt: -1 });

    const enriched = drives.map((drive) => {
      const base = serializeDrive(drive);
      const myApplication = appByDriveId.get(base.id) ?? null;

      if (!studentProfile) {
        return {
          ...base,
          eligible: false,
          ineligibilityReasons: [
            "Complete your Student Academic Profile first to check eligibility and apply.",
          ],
          myApplication,
        };
      }

      const result = evaluateEligibility(studentProfile, drive);
      return {
        ...base,
        eligible: result.eligible,
        ineligibilityReasons: result.reasons,
        myApplication,
      };
    });

    return NextResponse.json({
      hasProfile: Boolean(studentProfile),
      drives: enriched,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load drives.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession(["recruiter"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectToDatabase();

    const company = await CompanyProfile.findOne({
      userId: auth.session.userId,
    });
    if (!company) {
      return NextResponse.json(
        { error: "Create your Company Profile before posting a job drive." },
        { status: 400 }
      );
    }

    if (company.approvalStatus !== "approved") {
      return NextResponse.json(
        {
          error:
            "Your Company Profile must be approved by the Placement Officer before posting drives.",
        },
        { status: 403 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const jobType: JobType =
      body.jobType === "internship" ? "internship" : "full_time";
    const packageLpa = parseBoundedNumber(body.packageLpa, 0, 500);
    const location =
      typeof body.location === "string" ? body.location.trim() : "";
    const deadlineRaw =
      typeof body.applicationDeadline === "string"
        ? body.applicationDeadline
        : "";
    const deadline = new Date(deadlineRaw);

    const eligBody = (
      typeof body.eligibility === "object" && body.eligibility !== null
        ? body.eligibility
        : {}
    ) as Record<string, unknown>;

    const minCgpa = parseBoundedNumber(eligBody.minCgpa ?? 0, 0, 10);
    const maxBacklogs = parseBoundedNumber(eligBody.maxBacklogs ?? 0, 0, 50);
    const batchYear = parseBoundedNumber(eligBody.batchYear, 2000, 2100);
    const allowedDepartments = parseStringList(eligBody.allowedDepartments, {
      uppercase: true,
      maxItems: 20,
    });

    if (
      !title ||
      !description ||
      !location ||
      packageLpa === null ||
      Number.isNaN(deadline.getTime()) ||
      minCgpa === null ||
      maxBacklogs === null ||
      !Number.isInteger(maxBacklogs) ||
      batchYear === null
    ) {
      return NextResponse.json(
        {
          error:
            "Please provide valid title, description, location, package, deadline, batch year, CGPA, and backlog criteria.",
        },
        { status: 400 }
      );
    }

    const created = await JobDrive.create({
      companyId: company._id,
      recruiterId: auth.session.userId,
      companyName: company.companyName,
      title,
      description,
      jobType,
      packageLpa: Number(packageLpa.toFixed(2)),
      location,
      eligibility: {
        minCgpa: Number(minCgpa.toFixed(2)),
        maxBacklogs,
        allowedDepartments,
        batchYear: Math.trunc(batchYear),
      },
      applicationDeadline: deadline,
      status: "pending_approval",
    });

    return NextResponse.json(
      { drive: serializeDrive(created) },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create job drive.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
