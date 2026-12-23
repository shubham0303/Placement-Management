import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";

export type JobType = "full_time" | "internship";
export type DriveStatus = "pending_approval" | "open" | "closed";

export interface IEligibilityCriteria {
  minCgpa: number;
  maxBacklogs: number;
  allowedDepartments: string[];
  batchYear: number;
}

export interface IJobDrive extends Document {
  companyId: Types.ObjectId;
  recruiterId: Types.ObjectId;
  companyName: string;
  title: string;
  description: string;
  jobType: JobType;
  packageLpa: number;
  location: string;
  eligibility: IEligibilityCriteria;
  applicationDeadline: Date;
  status: DriveStatus;
  applicantCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const EligibilitySchema = new Schema<IEligibilityCriteria>(
  {
    minCgpa: { type: Number, required: true, min: 0, max: 10 },
    maxBacklogs: { type: Number, default: 0, min: 0 },
    allowedDepartments: {
      type: [String],
      default: [],
    },
    batchYear: { type: Number, required: true },
  },
  { _id: false }
);

const JobDriveSchema = new Schema<IJobDrive>(
  {
    companyId: {
      type: Schema.Types.ObjectId,
      ref: "CompanyProfile",
      required: true,
      index: true,
    },
    recruiterId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Extended reference avoids extra $lookup joins when listing drives
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, "Job title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Job description is required"],
      trim: true,
    },
    jobType: {
      type: String,
      enum: ["full_time", "internship"],
      default: "full_time",
    },
    packageLpa: {
      type: Number,
      required: [true, "Package (LPA) is required"],
      min: 0,
    },
    location: {
      type: String,
      required: [true, "Job location is required"],
      trim: true,
    },
    eligibility: {
      type: EligibilitySchema,
      required: true,
    },
    applicationDeadline: {
      type: Date,
      required: [true, "Application deadline is required"],
    },
    status: {
      type: String,
      enum: ["pending_approval", "open", "closed"],
      default: "pending_approval",
    },
    // Computed counter prevents storing an unbounded applicants array
    applicantCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

JobDriveSchema.index({ status: 1, applicationDeadline: 1 });

export const JobDrive: Model<IJobDrive> =
  models.JobDrive || model<IJobDrive>("JobDrive", JobDriveSchema);
