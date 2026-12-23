import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local not found. Create it from .env.example first.");
  }
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

loadEnvLocal();

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is missing in .env.local");
}

const { Schema, model, models } = mongoose;

const User =
  models.User ||
  model(
    "User",
    new Schema(
      {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true },
        passwordHash: { type: String, required: true, select: false },
        role: {
          type: String,
          enum: ["student", "admin", "recruiter"],
          required: true,
        },
        isActive: { type: Boolean, default: true },
      },
      { timestamps: true }
    )
  );

const StudentProfile =
  models.StudentProfile ||
  model(
    "StudentProfile",
    new Schema(
      {
        userId: { type: Schema.Types.ObjectId, ref: "User", unique: true },
        rollNumber: { type: String, required: true, unique: true, uppercase: true },
        department: { type: String, required: true, uppercase: true },
        batchYear: { type: Number, required: true },
        cgpa: { type: Number, required: true },
        activeBacklogs: { type: Number, default: 0 },
        skills: { type: [String], default: [] },
        resumeUrl: String,
        phone: String,
        placementStatus: {
          type: String,
          enum: ["unplaced", "placed", "opted_out"],
          default: "unplaced",
        },
        placedCompanyName: String,
      },
      { timestamps: true }
    )
  );

const CompanyProfile =
  models.CompanyProfile ||
  model(
    "CompanyProfile",
    new Schema(
      {
        userId: { type: Schema.Types.ObjectId, ref: "User", unique: true },
        companyName: { type: String, required: true },
        industry: { type: String, required: true },
        website: String,
        location: { type: String, required: true },
        description: String,
        hrName: { type: String, required: true },
        hrEmail: { type: String, required: true, lowercase: true },
        approvalStatus: {
          type: String,
          enum: ["pending", "approved", "rejected"],
          default: "pending",
        },
      },
      { timestamps: true }
    )
  );

const JobDrive =
  models.JobDrive ||
  model(
    "JobDrive",
    new Schema(
      {
        companyId: { type: Schema.Types.ObjectId, ref: "CompanyProfile", required: true },
        recruiterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        companyName: { type: String, required: true },
        title: { type: String, required: true },
        description: { type: String, required: true },
        jobType: { type: String, enum: ["full_time", "internship"], default: "full_time" },
        packageLpa: { type: Number, required: true },
        location: { type: String, required: true },
        eligibility: {
          minCgpa: { type: Number, required: true },
          maxBacklogs: { type: Number, default: 0 },
          allowedDepartments: { type: [String], default: [] },
          batchYear: { type: Number, required: true },
        },
        applicationDeadline: { type: Date, required: true },
        status: {
          type: String,
          enum: ["pending_approval", "open", "closed"],
          default: "pending_approval",
        },
        applicantCount: { type: Number, default: 0 },
      },
      { timestamps: true }
    )
  );

const Application =
  models.Application ||
  model(
    "Application",
    new Schema(
      {
        driveId: { type: Schema.Types.ObjectId, ref: "JobDrive", required: true },
        studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true },
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        studentSnapshot: {
          name: String,
          rollNumber: String,
          department: String,
          cgpa: Number,
          resumeUrl: String,
        },
        status: {
          type: String,
          enum: ["applied", "shortlisted", "interview", "selected", "rejected"],
          default: "applied",
        },
        remarks: String,
        appliedAt: { type: Date, default: Date.now },
      },
      { timestamps: true }
    )
  );

async function upsertUser(name, email, role, passwordHash) {
  return User.findOneAndUpdate(
    { email },
    { $setOnInsert: { name, email, role, passwordHash, isActive: true } },
    { upsert: true, new: true }
  );
}

async function main() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  console.log("Connected to MongoDB.");

  const passwordHash = await bcrypt.hash("Demo@123", 10);

  // 1. Admin
  await upsertUser("Dr. Meera Nair", "admin@campus.edu", "admin", passwordHash);

  // 2. Recruiters & Companies
  const companySpecs = [
    {
      email: "recruiter.acme@company.com",
      userName: "Karan Mehta",
      companyName: "Acme Cloud Systems",
      industry: "Cloud & Distributed Software",
      website: "https://acme-cloud.example.com",
      location: "Bengaluru",
      description: "Enterprise cloud infrastructure and developer tools.",
      hrName: "Karan Mehta",
      hrEmail: "hr@acme-cloud.example.com",
      approvalStatus: "approved",
    },
    {
      email: "recruiter.finedge@company.com",
      userName: "Neha Kulkarni",
      companyName: "FinEdge Analytics",
      industry: "FinTech & Data Science",
      website: "https://finedge.example.com",
      location: "Mumbai",
      description: "Real-time payments intelligence and risk modeling.",
      hrName: "Neha Kulkarni",
      hrEmail: "talent@finedge.example.com",
      approvalStatus: "approved",
    },
    {
      email: "recruiter.vertex@company.com",
      userName: "Siddharth Rao",
      companyName: "Vertex Robotics",
      industry: "Robotics & Embedded Systems",
      website: "https://vertex-robotics.example.com",
      location: "Pune",
      description: "Autonomous warehouse robotics and edge firmware.",
      hrName: "Siddharth Rao",
      hrEmail: "careers@vertex-robotics.example.com",
      approvalStatus: "approved",
    },
    {
      email: "recruiter.novabio@company.com",
      userName: "Divya Menon",
      companyName: "NovaBio Labs",
      industry: "Bioinformatics & HealthTech",
      website: "https://novabio.example.com",
      location: "Hyderabad",
      description: "Genomic data pipelines and clinical AI.",
      hrName: "Divya Menon",
      hrEmail: "jobs@novabio.example.com",
      approvalStatus: "pending",
    },
  ];

  const companyByName = new Map();
  for (const spec of companySpecs) {
    const user = await upsertUser(
      spec.userName,
      spec.email,
      "recruiter",
      passwordHash
    );
    const company = await CompanyProfile.findOneAndUpdate(
      { userId: user._id },
      {
        $setOnInsert: {
          userId: user._id,
          companyName: spec.companyName,
          industry: spec.industry,
          website: spec.website,
          location: spec.location,
          description: spec.description,
          hrName: spec.hrName,
          hrEmail: spec.hrEmail,
          approvalStatus: spec.approvalStatus,
        },
      },
      { upsert: true, new: true }
    );
    companyByName.set(spec.companyName, { user, company });
  }

  // 3. Job Drives
  const driveSpecs = [
    {
      companyName: "Acme Cloud Systems",
      title: "Software Development Engineer (SDE-1)",
      description:
        "Build scalable backend microservices and Next.js dashboards. Hiring process: Online Coding Test + 2 Technical Interviews + HR.",
      jobType: "full_time",
      packageLpa: 14.5,
      location: "Bengaluru",
      eligibility: {
        minCgpa: 7.5,
        maxBacklogs: 0,
        allowedDepartments: ["CSE", "IT", "ECE"],
        batchYear: 2026,
      },
      applicationDeadline: new Date("2027-02-15T23:59:59Z"),
      status: "open",
    },
    {
      companyName: "Acme Cloud Systems",
      title: "Cloud Platform Intern",
      description:
        "6-month paid internship working on Kubernetes observability and CI/CD automation with PPO opportunity.",
      jobType: "internship",
      packageLpa: 6.0,
      location: "Bengaluru / Hybrid",
      eligibility: {
        minCgpa: 7.0,
        maxBacklogs: 1,
        allowedDepartments: [],
        batchYear: 2026,
      },
      applicationDeadline: new Date("2027-02-28T23:59:59Z"),
      status: "open",
    },
    {
      companyName: "FinEdge Analytics",
      title: "Data Analyst",
      description:
        "Analyze financial transaction streams, build SQL/Python models, and present insights to product teams.",
      jobType: "full_time",
      packageLpa: 10.0,
      location: "Mumbai",
      eligibility: {
        minCgpa: 7.0,
        maxBacklogs: 0,
        allowedDepartments: ["CSE", "IT", "ECE", "EEE"],
        batchYear: 2026,
      },
      applicationDeadline: new Date("2027-03-01T23:59:59Z"),
      status: "open",
    },
    {
      companyName: "Vertex Robotics",
      title: "Embedded Systems Engineer",
      description:
        "Develop RTOS firmware in C/C++ for autonomous mobile robots and sensor fusion modules.",
      jobType: "full_time",
      packageLpa: 11.2,
      location: "Pune",
      eligibility: {
        minCgpa: 6.5,
        maxBacklogs: 1,
        allowedDepartments: ["ECE", "EEE", "MECH"],
        batchYear: 2026,
      },
      applicationDeadline: new Date("2027-03-10T23:59:59Z"),
      status: "open",
    },
    {
      companyName: "FinEdge Analytics",
      title: "Quantitative Research Intern",
      description:
        "Summer internship focused on statistical modeling and algorithmic risk scoring.",
      jobType: "internship",
      packageLpa: 8.5,
      location: "Mumbai",
      eligibility: {
        minCgpa: 8.5,
        maxBacklogs: 0,
        allowedDepartments: ["CSE", "IT"],
        batchYear: 2026,
      },
      applicationDeadline: new Date("2027-03-20T23:59:59Z"),
      status: "pending_approval",
    },
  ];

  const driveByTitle = new Map();
  for (const spec of driveSpecs) {
    const owner = companyByName.get(spec.companyName);
    const drive = await JobDrive.findOneAndUpdate(
      { companyId: owner.company._id, title: spec.title },
      {
        $setOnInsert: {
          companyId: owner.company._id,
          recruiterId: owner.user._id,
          companyName: spec.companyName,
          title: spec.title,
          description: spec.description,
          jobType: spec.jobType,
          packageLpa: spec.packageLpa,
          location: spec.location,
          eligibility: spec.eligibility,
          applicationDeadline: spec.applicationDeadline,
          status: spec.status,
          applicantCount: 0,
        },
      },
      { upsert: true, new: true }
    );
    driveByTitle.set(spec.title, drive);
  }

  // 4. Students
  const studentSpecs = [
    {
      name: "Aarav Sharma",
      email: "aarav@campus.edu",
      rollNumber: "22CS101",
      department: "CSE",
      batchYear: 2026,
      cgpa: 8.9,
      activeBacklogs: 0,
      skills: ["TypeScript", "Next.js", "Node.js", "MongoDB"],
      resumeUrl: "https://example.com/resumes/aarav-sharma.pdf",
      phone: "+91 98765 10101",
      placementStatus: "placed",
      placedCompanyName: "Acme Cloud Systems",
    },
    {
      name: "Priya Patel",
      email: "priya@campus.edu",
      rollNumber: "22IT104",
      department: "IT",
      batchYear: 2026,
      cgpa: 8.4,
      activeBacklogs: 0,
      skills: ["Python", "SQL", "React", "Docker"],
      resumeUrl: "https://example.com/resumes/priya-patel.pdf",
      phone: "+91 98765 10104",
      placementStatus: "unplaced",
    },
    {
      name: "Rohan Verma",
      email: "rohan@campus.edu",
      rollNumber: "22EC208",
      department: "ECE",
      batchYear: 2026,
      cgpa: 7.8,
      activeBacklogs: 0,
      skills: ["C++", "RTOS", "Embedded Linux", "Java"],
      resumeUrl: "https://example.com/resumes/rohan-verma.pdf",
      phone: "+91 98765 20208",
      placementStatus: "unplaced",
    },
    {
      name: "Sneha Iyer",
      email: "sneha@campus.edu",
      rollNumber: "22CS115",
      department: "CSE",
      batchYear: 2026,
      cgpa: 7.2,
      activeBacklogs: 1,
      skills: ["JavaScript", "HTML/CSS", "AWS", "Linux"],
      resumeUrl: "https://example.com/resumes/sneha-iyer.pdf",
      phone: "+91 98765 10115",
      placementStatus: "unplaced",
    },
    {
      name: "Vikram Rao",
      email: "vikram@campus.edu",
      rollNumber: "22ME302",
      department: "MECH",
      batchYear: 2026,
      cgpa: 7.6,
      activeBacklogs: 0,
      skills: ["CAD", "ROS2", "C++", "Control Systems"],
      resumeUrl: "https://example.com/resumes/vikram-rao.pdf",
      phone: "+91 98765 30302",
      placementStatus: "placed",
      placedCompanyName: "Vertex Robotics",
    },
    {
      name: "Ananya Das",
      email: "ananya@campus.edu",
      rollNumber: "22EE109",
      department: "EEE",
      batchYear: 2026,
      cgpa: 8.1,
      activeBacklogs: 0,
      skills: ["Python", "MATLAB", "Embedded C", "SQL"],
      resumeUrl: "https://example.com/resumes/ananya-das.pdf",
      phone: "+91 98765 10109",
      placementStatus: "unplaced",
    },
  ];

  const studentByEmail = new Map();
  for (const spec of studentSpecs) {
    const user = await upsertUser(spec.name, spec.email, "student", passwordHash);
    const profile = await StudentProfile.findOneAndUpdate(
      { userId: user._id },
      {
        $setOnInsert: {
          userId: user._id,
          rollNumber: spec.rollNumber,
          department: spec.department,
          batchYear: spec.batchYear,
          cgpa: spec.cgpa,
          activeBacklogs: spec.activeBacklogs,
          skills: spec.skills,
          resumeUrl: spec.resumeUrl,
          phone: spec.phone,
          placementStatus: spec.placementStatus,
          placedCompanyName: spec.placedCompanyName,
        },
      },
      { upsert: true, new: true }
    );
    studentByEmail.set(spec.email, { user, profile });
  }

  // 5. Applications
  const applicationSpecs = [
    {
      studentEmail: "aarav@campus.edu",
      driveTitle: "Software Development Engineer (SDE-1)",
      status: "selected",
      remarks: "Selected for SDE-1 after final HR round.",
    },
    {
      studentEmail: "aarav@campus.edu",
      driveTitle: "Data Analyst",
      status: "shortlisted",
      remarks: "Cleared online aptitude assessment.",
    },
    {
      studentEmail: "priya@campus.edu",
      driveTitle: "Software Development Engineer (SDE-1)",
      status: "interview",
      remarks: "Technical Round 2 scheduled.",
    },
    {
      studentEmail: "priya@campus.edu",
      driveTitle: "Data Analyst",
      status: "applied",
      remarks: "",
    },
    {
      studentEmail: "rohan@campus.edu",
      driveTitle: "Software Development Engineer (SDE-1)",
      status: "shortlisted",
      remarks: "Shortlisted for coding interview.",
    },
    {
      studentEmail: "rohan@campus.edu",
      driveTitle: "Embedded Systems Engineer",
      status: "interview",
      remarks: "Hardware & RTOS round completed.",
    },
    {
      studentEmail: "sneha@campus.edu",
      driveTitle: "Cloud Platform Intern",
      status: "applied",
      remarks: "",
    },
    {
      studentEmail: "vikram@campus.edu",
      driveTitle: "Embedded Systems Engineer",
      status: "selected",
      remarks: "Offered Embedded Engineer role at Pune R&D.",
    },
    {
      studentEmail: "ananya@campus.edu",
      driveTitle: "Data Analyst",
      status: "rejected",
      remarks: "Did not clear SQL case study round.",
    },
    {
      studentEmail: "ananya@campus.edu",
      driveTitle: "Embedded Systems Engineer",
      status: "shortlisted",
      remarks: "Shortlisted for technical interview.",
    },
  ];

  for (const spec of applicationSpecs) {
    const student = studentByEmail.get(spec.studentEmail);
    const drive = driveByTitle.get(spec.driveTitle);
    if (!student || !drive) continue;

    await Application.findOneAndUpdate(
      { driveId: drive._id, studentId: student.profile._id },
      {
        $setOnInsert: {
          driveId: drive._id,
          studentId: student.profile._id,
          userId: student.user._id,
          studentSnapshot: {
            name: student.user.name,
            rollNumber: student.profile.rollNumber,
            department: student.profile.department,
            cgpa: student.profile.cgpa,
            resumeUrl: student.profile.resumeUrl,
          },
          status: spec.status,
          remarks: spec.remarks || undefined,
          appliedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );
  }

  // Sync accurate applicantCount on every seeded drive
  for (const drive of driveByTitle.values()) {
    const count = await Application.countDocuments({ driveId: drive._id });
    await JobDrive.updateOne({ _id: drive._id }, { $set: { applicantCount: count } });
  }

  console.log("Seed complete!");
  console.log("Demo password for all seeded accounts: Demo@123");
  console.log("Admin:     admin@campus.edu");
  console.log("Recruiter: recruiter.acme@company.com");
  console.log("Student:   priya@campus.edu (unplaced) / aarav@campus.edu (placed)");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
