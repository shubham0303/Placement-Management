import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth-guards";
import { connectToDatabase } from "@/lib/mongodb";
import { isValidObjectId } from "@/lib/validation";
import { Application, JobDrive, StudentProfile } from "@/models";
import type { ApplicationStatus } from "@/types";

const ALLOWED_STATUSES: ApplicationStatus[] = [
  "applied",
  "shortlisted",
  "interview",
  "selected",
  "rejected",
];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["recruiter", "admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json(
      { error: "Invalid application ID." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as {
      status?: unknown;
      remarks?: unknown;
    };

    const nextStatus = body.status as ApplicationStatus | undefined;
    const remarks = typeof body.remarks === "string" ? body.remarks.trim() : "";

    if (!nextStatus || !ALLOWED_STATUSES.includes(nextStatus)) {
      return NextResponse.json(
        { error: "Invalid application status." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const application = await Application.findById(id);
    if (!application) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 }
      );
    }

    const drive = await JobDrive.findById(application.driveId);
    if (!drive) {
      return NextResponse.json(
        { error: "Associated job drive not found." },
        { status: 404 }
      );
    }

    if (
      auth.session.role === "recruiter" &&
      drive.recruiterId.toString() !== auth.session.userId
    ) {
      return NextResponse.json(
        { error: "You can only review applicants for your own job drives." },
        { status: 403 }
      );
    }

    const previousStatus = application.status;
    application.status = nextStatus;
    application.remarks = remarks || undefined;
    await application.save();

    // Sync student placementStatus when an offer is issued or revoked
    if (nextStatus === "selected") {
      await StudentProfile.updateOne(
        { _id: application.studentId },
        {
          $set: {
            placementStatus: "placed",
            placedCompanyName: drive.companyName,
          },
        }
      );
    } else if (previousStatus === "selected") {
      const otherSelected = await Application.findOne({
        studentId: application.studentId,
        status: "selected",
        _id: { $ne: application._id },
      });

      if (otherSelected) {
        const otherDrive = await JobDrive.findById(otherSelected.driveId);
        await StudentProfile.updateOne(
          { _id: application.studentId },
          {
            $set: {
              placementStatus: "placed",
              placedCompanyName: otherDrive?.companyName ?? "",
            },
          }
        );
      } else {
        await StudentProfile.updateOne(
          { _id: application.studentId, placementStatus: "placed" },
          {
            $set: { placementStatus: "unplaced" },
            $unset: { placedCompanyName: "" },
          }
        );
      }
    }

    return NextResponse.json({
      application: {
        id: application._id.toString(),
        status: application.status,
        remarks: application.remarks ?? "",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update application.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
