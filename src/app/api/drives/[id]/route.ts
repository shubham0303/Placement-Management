import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth-guards";
import { connectToDatabase } from "@/lib/mongodb";
import { isValidObjectId } from "@/lib/validation";
import { JobDrive } from "@/models";
import type { DriveStatus } from "@/types";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["recruiter", "admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid drive ID." }, { status: 400 });
  }

  try {
    const body = (await request.json()) as { status?: unknown };
    const nextStatus = body.status as DriveStatus | undefined;

    if (
      nextStatus !== "pending_approval" &&
      nextStatus !== "open" &&
      nextStatus !== "closed"
    ) {
      return NextResponse.json(
        { error: "Invalid drive status." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const drive = await JobDrive.findById(id);
    if (!drive) {
      return NextResponse.json(
        { error: "Job drive not found." },
        { status: 404 }
      );
    }

    if (auth.session.role === "recruiter") {
      if (drive.recruiterId.toString() !== auth.session.userId) {
        return NextResponse.json(
          { error: "You can only manage your own job drives." },
          { status: 403 }
        );
      }
      // Recruiters may close their own drives; only admins can approve/open
      if (nextStatus !== "closed") {
        return NextResponse.json(
          {
            error:
              "Only the Placement Officer (Admin) can approve or reopen a drive.",
          },
          { status: 403 }
        );
      }
    }

    drive.status = nextStatus;
    await drive.save();

    return NextResponse.json({
      drive: {
        id: drive._id.toString(),
        status: drive.status,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update drive.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
