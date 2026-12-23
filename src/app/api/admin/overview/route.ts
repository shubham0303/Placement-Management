import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth-guards";
import { connectToDatabase } from "@/lib/mongodb";
import {
  Application,
  CompanyProfile,
  JobDrive,
  StudentProfile,
  User,
} from "@/models";

export async function GET() {
  const auth = await requireApiSession(["admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectToDatabase();

    const [students, companies, drives, applications, studentUsers] =
      await Promise.all([
        StudentProfile.find().sort({ department: 1, cgpa: -1 }),
        CompanyProfile.find().sort({ createdAt: -1 }),
        JobDrive.find().sort({ createdAt: -1 }),
        Application.find().sort({ appliedAt: -1 }),
        User.find({ role: "student" }).select("name email"),
      ]);

    const userMap = new Map(
      studentUsers.map((u) => [
        u._id.toString(),
        { name: u.name, email: u.email },
      ])
    );

    const driveMap = new Map(drives.map((d) => [d._id.toString(), d]));

    const totalStudents = students.length;
    const placedStudents = students.filter(
      (s) => s.placementStatus === "placed"
    ).length;
    const optedOutStudents = students.filter(
      (s) => s.placementStatus === "opted_out"
    ).length;
    const eligiblePool = Math.max(totalStudents - optedOutStudents, 0);
    const placementRate =
      eligiblePool > 0
        ? Number(((placedStudents / eligiblePool) * 100).toFixed(1))
        : 0;

    const selectedApps = applications.filter((a) => a.status === "selected");
    const packages = selectedApps
      .map((a) => driveMap.get(a.driveId.toString())?.packageLpa)
      .filter((p): p is number => typeof p === "number");

    const averagePackageLpa =
      packages.length > 0
        ? Number(
            (packages.reduce((sum, v) => sum + v, 0) / packages.length).toFixed(
              2
            )
          )
        : 0;
    const highestPackageLpa =
      packages.length > 0 ? Math.max(...packages) : 0;

    // Department-wise placement breakdown
    const deptStatsMap = new Map<
      string,
      { department: string; total: number; placed: number }
    >();
    for (const s of students) {
      const entry = deptStatsMap.get(s.department) ?? {
        department: s.department,
        total: 0,
        placed: 0,
      };
      entry.total += 1;
      if (s.placementStatus === "placed") {
        entry.placed += 1;
      }
      deptStatsMap.set(s.department, entry);
    }

    return NextResponse.json({
      stats: {
        totalStudents,
        placedStudents,
        optedOutStudents,
        placementRate,
        totalCompanies: companies.length,
        pendingCompanies: companies.filter(
          (c) => c.approvalStatus === "pending"
        ).length,
        approvedCompanies: companies.filter(
          (c) => c.approvalStatus === "approved"
        ).length,
        totalDrives: drives.length,
        openDrives: drives.filter((d) => d.status === "open").length,
        pendingDrives: drives.filter((d) => d.status === "pending_approval")
          .length,
        totalApplications: applications.length,
        totalOffers: selectedApps.length,
        averagePackageLpa,
        highestPackageLpa,
      },
      departmentBreakdown: Array.from(deptStatsMap.values()),
      companies: companies.map((c) => ({
        id: c._id.toString(),
        userId: c.userId.toString(),
        companyName: c.companyName,
        industry: c.industry,
        website: c.website ?? "",
        location: c.location,
        description: c.description ?? "",
        hrName: c.hrName,
        hrEmail: c.hrEmail,
        approvalStatus: c.approvalStatus,
      })),
      drives: drives.map((d) => ({
        id: d._id.toString(),
        companyId: d.companyId.toString(),
        recruiterId: d.recruiterId.toString(),
        companyName: d.companyName,
        title: d.title,
        description: d.description,
        jobType: d.jobType,
        packageLpa: d.packageLpa,
        location: d.location,
        eligibility: d.eligibility,
        applicationDeadline: d.applicationDeadline.toISOString(),
        status: d.status,
        applicantCount: d.applicantCount,
        createdAt: d.createdAt.toISOString(),
      })),
      students: students.map((s) => {
        const account = userMap.get(s.userId.toString());
        return {
          id: s._id.toString(),
          userId: s.userId.toString(),
          name: account?.name ?? "Student",
          email: account?.email ?? "",
          rollNumber: s.rollNumber,
          department: s.department,
          batchYear: s.batchYear,
          cgpa: s.cgpa,
          activeBacklogs: s.activeBacklogs,
          placementStatus: s.placementStatus,
          placedCompanyName: s.placedCompanyName ?? "",
          resumeUrl: s.resumeUrl ?? "",
        };
      }),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load admin overview.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
