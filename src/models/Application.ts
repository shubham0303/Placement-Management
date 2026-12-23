import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";

export type ApplicationStatus =
  | "applied"
  | "shortlisted"
  | "interview"
  | "selected"
  | "rejected";

export interface IStudentSnapshot {
  name: string;
  rollNumber: string;
  department: string;
  cgpa: number;
  resumeUrl?: string;
}

export interface IApplication extends Document {
  driveId: Types.ObjectId;
  studentId: Types.ObjectId;
  userId: Types.ObjectId;
  studentSnapshot: IStudentSnapshot;
  status: ApplicationStatus;
  remarks?: string;
  appliedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const StudentSnapshotSchema = new Schema<IStudentSnapshot>(
  {
    name: { type: String, required: true, trim: true },
    rollNumber: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    cgpa: { type: Number, required: true },
    resumeUrl: { type: String, trim: true },
  },
  { _id: false }
);

const ApplicationSchema = new Schema<IApplication>(
  {
    driveId: {
      type: Schema.Types.ObjectId,
      ref: "JobDrive",
      required: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "StudentProfile",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Extended reference lets recruiters list applicants without extra joins
    studentSnapshot: {
      type: StudentSnapshotSchema,
      required: true,
    },
    status: {
      type: String,
      enum: ["applied", "shortlisted", "interview", "selected", "rejected"],
      default: "applied",
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: [500, "Remarks cannot exceed 500 characters"],
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Prevent duplicate applications for the same drive and student
ApplicationSchema.index({ driveId: 1, studentId: 1 }, { unique: true });
// Fast student "My Applications" lookup
ApplicationSchema.index({ userId: 1, status: 1 });

export const Application: Model<IApplication> =
  models.Application ||
  model<IApplication>("Application", ApplicationSchema);
