import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth-guards";
import { evaluateEligibility } from "@/lib/eligibility";
import { connectToDatabase } from "@/lib/mongodb";
import { isValidObjectId } from "@/lib/validation";
import { Application, JobDrive, StudentProfile } from "@/models";

export async function GET(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectToDatabase();
    const { role, userId } = auth.session;
    const driveIdParam = request.nextUrl.searchParams.get("driveId");

    if (driveIdParam && !isValidObjectId(driveIdParam)) {
      return NextResponse.json(
        { error: "Invalid driveId filter." },
        { status: 400 }
      );
    }

    if (role === "student") {
      const apps = await Application.find({ userId }).sort({ appliedAt: -1 });
      const driveIds = apps.map((a) => a.driveId);
      const drives = await JobDrive.find({ _id: { $in: driveIds } });
      const driveMap = new Map(drives.map((d) => [d._id.toString(), d]));

      const result = apps.map((app) => {
        const drive = driveMap.get(app.driveId.toString());
        return {
          id: app._id.toString(),
          driveId: app.driveId.toString(),
          studentId: app.studentId.toString(),
          userId: app.userId.toString(),
          studentSnapshot: app.studentSnapshot,
          driveSummary: drive
            ? {
                title: drive.title,
                companyName: drive.companyName,
                packageLpa: drive.packageLpa,
                jobType: drive.jobType,
                location: drive.location,
                status: drive.status,
              }
            : undefined,
          status: app.status,
          remarks: app.remarks ?? "",
          appliedAt: app.appliedAt.toISOString(),
        };
      });

      return NextResponse.json({ applications: result });
    }

    if (role === "recruiter") {
      const recruiterDrives = await JobDrive.find({ recruiterId: userId });
      const ownedIds = new Set(recruiterDrives.map((d) => d._id.toString()));
      const driveMap = new Map(
        recruiterDrives.map((d) => [d._id.toString(), d])
      );

      if (driveIdParam && !ownedIds.has(driveIdParam)) {
        return NextResponse.json(
          { error: "Drive not found or not owned by your account." },
          { status: 404 }
        );
      }

      const targetDriveIds = driveIdParam
        ? [driveIdParam]
        : Array.from(ownedIds);

      const apps = await Application.find({
        driveId: { $in: targetDriveIds },
      }).sort({ appliedAt: -1 });

      const result = apps.map((app) => {
        const drive = driveMap.get(app.driveId.toString());
        return {
          id: app._id.toString(),
          driveId: app.driveId.toString(),
          studentId: app.studentId.toString(),
          userId: app.userId.toString(),
          studentSnapshot: app.studentSnapshot,
          driveSummary: drive
            ? {
                title: drive.title,
                companyName: drive.companyName,
                packageLpa: drive.packageLpa,
                jobType: drive.jobType,
                location: drive.location,
                status: drive.status,
              }
            : undefined,
          status: app.status,
          remarks: app.remarks ?? "",
          appliedAt: app.appliedAt.toISOString(),
        };
      });

      return NextResponse.json({ applications: result });
    }

    // Admin view
    const query = driveIdParam ? { driveId: driveIdParam } : {};
    const apps = await Application.find(query)
      .sort({ appliedAt: -1 })
      .limit(200);
    const drives = await JobDrive.find({
      _id: { $in: apps.map((a) => a.driveId) },
    });
    const driveMap = new Map(drives.map((d) => [d._id.toString(), d]));

    const result = apps.map((app) => {
      const drive = driveMap.get(app.driveId.toString());
      return {
        id: app._id.toString(),
        driveId: app.driveId.toString(),
        studentId: app.studentId.toString(),
        userId: app.userId.toString(),
        studentSnapshot: app.studentSnapshot,
        driveSummary: drive
          ? {
              title: drive.title,
              companyName: drive.companyName,
              packageLpa: drive.packageLpa,
              jobType: drive.jobType,
              location: drive.location,
              status: drive.status,
            }
          : undefined,
        status: app.status,
        remarks: app.remarks ?? "",
        appliedAt: app.appliedAt.toISOString(),
      };
    });

    return NextResponse.json({ applications: result });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load applications.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession(["student"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = (await request.json()) as { driveId?: unknown };
    const driveId = typeof body.driveId === "string" ? body.driveId.trim() : "";

    if (!driveId || !isValidObjectId(driveId)) {
      return NextResponse.json(
        { error: "A valid driveId is required." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const [studentProfile, drive] = await Promise.all([
      StudentProfile.findOne({ userId: auth.session.userId }),
      JobDrive.findById(driveId),
    ]);

    if (!studentProfile) {
      return NextResponse.json(
        {
          error:
            "Complete your Student Academic Profile before applying to drives.",
        },
        { status: 400 }
      );
    }

    if (!drive) {
      return NextResponse.json(
        { error: "Job drive not found." },
        { status: 404 }
      );
    }

    const eligibility = evaluateEligibility(studentProfile, drive);
    if (!eligibility.eligible) {
      return NextResponse.json(
        {
          error: eligibility.reasons[0] ?? "You are not eligible for this drive.",
          reasons: eligibility.reasons,
        },
        { status: 400 }
      );
    }

    const existing = await Application.findOne({
      driveId: drive._id,
      studentId: studentProfile._id,
    });
    if (existing) {
      return NextResponse.json(
        { error: "You have already applied to this job drive." },
        { status: 409 }
      );
    }

    const created = await Application.create({
      driveId: drive._id,
      studentId: studentProfile._id,
      userId: auth.session.userId,
      studentSnapshot: {
        name: auth.session.name,
        rollNumber: studentProfile.rollNumber,
        department: studentProfile.department,
        cgpa: studentProfile.cgpa,
        resumeUrl: studentProfile.resumeUrl,
      },
      status: "applied",
    });

    await JobDrive.updateOne(
      { _id: drive._id },
      { $inc: { applicantCount: 1 } }
    );

    return NextResponse.json(
      {
        application: {
          id: created._id.toString(),
          driveId: created.driveId.toString(),
          status: created.status,
          appliedAt: created.appliedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        { error: "You have already applied to this job drive." },
        { status: 409 }
      );
    }
    const message =
      error instanceof Error ? error.message : "Application submission failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
