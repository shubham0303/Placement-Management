import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth-guards";
import { connectToDatabase } from "@/lib/mongodb";
import {
  isValidHttpUrl,
  parseBoundedNumber,
  parseStringList,
} from "@/lib/validation";
import { StudentProfile, type IStudentProfile } from "@/models";

function serializeStudentProfile(doc: IStudentProfile) {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    rollNumber: doc.rollNumber,
    department: doc.department,
    batchYear: doc.batchYear,
    cgpa: doc.cgpa,
    activeBacklogs: doc.activeBacklogs,
    skills: doc.skills ?? [],
    resumeUrl: doc.resumeUrl ?? "",
    phone: doc.phone ?? "",
    placementStatus: doc.placementStatus,
    placedCompanyName: doc.placedCompanyName ?? "",
  };
}

export async function GET() {
  const auth = await requireApiSession(["student"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectToDatabase();
    const profile = await StudentProfile.findOne({
      userId: auth.session.userId,
    });

    return NextResponse.json({
      profile: profile ? serializeStudentProfile(profile) : null,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load profile.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireApiSession(["student"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = (await request.json()) as Record<string, unknown>;

    const rollNumber =
      typeof body.rollNumber === "string"
        ? body.rollNumber.trim().toUpperCase()
        : "";
    const department =
      typeof body.department === "string"
        ? body.department.trim().toUpperCase()
        : "";
    const batchYear = parseBoundedNumber(body.batchYear, 2000, 2100);
    const cgpa = parseBoundedNumber(body.cgpa, 0, 10);
    const activeBacklogs = parseBoundedNumber(
      body.activeBacklogs ?? 0,
      0,
      50
    );
    const skills = parseStringList(body.skills, { maxItems: 25 });
    const resumeUrl =
      typeof body.resumeUrl === "string" ? body.resumeUrl.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const requestedStatus =
      typeof body.placementStatus === "string" ? body.placementStatus : undefined;

    if (!rollNumber || !department || batchYear === null || cgpa === null) {
      return NextResponse.json(
        {
          error:
            "Roll number, department, valid batch year (2000-2100), and CGPA (0-10) are required.",
        },
        { status: 400 }
      );
    }

    if (activeBacklogs === null || !Number.isInteger(activeBacklogs)) {
      return NextResponse.json(
        { error: "Active backlogs must be a whole number (0 or greater)." },
        { status: 400 }
      );
    }

    if (resumeUrl && !isValidHttpUrl(resumeUrl)) {
      return NextResponse.json(
        { error: "Resume URL must start with http:// or https://." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const existing = await StudentProfile.findOne({
      userId: auth.session.userId,
    });

    // Only allow toggling between unplaced and opted_out; placed status is managed via selections
    let placementStatus = existing?.placementStatus ?? "unplaced";
    if (
      existing?.placementStatus !== "placed" &&
      (requestedStatus === "unplaced" || requestedStatus === "opted_out")
    ) {
      placementStatus = requestedStatus;
    }

    const updated = await StudentProfile.findOneAndUpdate(
      { userId: auth.session.userId },
      {
        $set: {
          userId: auth.session.userId,
          rollNumber,
          department,
          batchYear: Math.trunc(batchYear),
          cgpa: Number(cgpa.toFixed(2)),
          activeBacklogs,
          skills,
          resumeUrl: resumeUrl || undefined,
          phone: phone || undefined,
          placementStatus,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    return NextResponse.json({
      profile: serializeStudentProfile(updated),
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        { error: "This roll number is already registered to another student." },
        { status: 409 }
      );
    }
    const message =
      error instanceof Error ? error.message : "Failed to save profile.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
