import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth-guards";
import { connectToDatabase } from "@/lib/mongodb";
import { isValidObjectId } from "@/lib/validation";
import { CompanyProfile } from "@/models";
import type { ApprovalStatus } from "@/types";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid company ID." }, { status: 400 });
  }

  try {
    const body = (await request.json()) as { approvalStatus?: unknown };
    const approvalStatus = body.approvalStatus as ApprovalStatus | undefined;

    if (
      approvalStatus !== "pending" &&
      approvalStatus !== "approved" &&
      approvalStatus !== "rejected"
    ) {
      return NextResponse.json(
        { error: "Invalid approvalStatus value." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const updated = await CompanyProfile.findByIdAndUpdate(
      id,
      { $set: { approvalStatus } },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Company profile not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      company: {
        id: updated._id.toString(),
        approvalStatus: updated.approvalStatus,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update company.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
