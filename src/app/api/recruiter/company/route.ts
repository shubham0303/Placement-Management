import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth-guards";
import { connectToDatabase } from "@/lib/mongodb";
import { isValidHttpUrl } from "@/lib/validation";
import { CompanyProfile, type ICompanyProfile } from "@/models";

function serializeCompany(doc: ICompanyProfile) {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    companyName: doc.companyName,
    industry: doc.industry,
    website: doc.website ?? "",
    location: doc.location,
    description: doc.description ?? "",
    hrName: doc.hrName,
    hrEmail: doc.hrEmail,
    approvalStatus: doc.approvalStatus,
  };
}

export async function GET() {
  const auth = await requireApiSession(["recruiter"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectToDatabase();
    const company = await CompanyProfile.findOne({
      userId: auth.session.userId,
    });

    return NextResponse.json({
      company: company ? serializeCompany(company) : null,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load company.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireApiSession(["recruiter"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = (await request.json()) as Record<string, unknown>;

    const companyName =
      typeof body.companyName === "string" ? body.companyName.trim() : "";
    const industry =
      typeof body.industry === "string" ? body.industry.trim() : "";
    const website = typeof body.website === "string" ? body.website.trim() : "";
    const location =
      typeof body.location === "string" ? body.location.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const hrName = typeof body.hrName === "string" ? body.hrName.trim() : "";
    const hrEmail =
      typeof body.hrEmail === "string"
        ? body.hrEmail.trim().toLowerCase()
        : "";

    if (!companyName || !industry || !location || !hrName || !hrEmail) {
      return NextResponse.json(
        {
          error:
            "Company name, industry, location, HR name, and HR email are required.",
        },
        { status: 400 }
      );
    }

    if (website && !isValidHttpUrl(website)) {
      return NextResponse.json(
        { error: "Company website URL must start with http:// or https://." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const existing = await CompanyProfile.findOne({
      userId: auth.session.userId,
    });

    // Preserve approved status if already approved; reset rejected to pending for re-review
    const nextApprovalStatus =
      existing?.approvalStatus === "approved" ? "approved" : "pending";

    const updated = await CompanyProfile.findOneAndUpdate(
      { userId: auth.session.userId },
      {
        $set: {
          userId: auth.session.userId,
          companyName,
          industry,
          website: website || undefined,
          location,
          description: description || undefined,
          hrName,
          hrEmail,
          approvalStatus: nextApprovalStatus,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    return NextResponse.json({
      company: serializeCompany(updated),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save company.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
