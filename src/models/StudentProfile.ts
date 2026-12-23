import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";

export type PlacementStatus = "unplaced" | "placed" | "opted_out";

export interface IStudentProfile extends Document {
  userId: Types.ObjectId;
  rollNumber: string;
  department: string;
  batchYear: number;
  cgpa: number;
  activeBacklogs: number;
  skills: string[];
  resumeUrl?: string;
  phone?: string;
  placementStatus: PlacementStatus;
  placedCompanyName?: string;
  createdAt: Date;
  updatedAt: Date;
}

const StudentProfileSchema = new Schema<IStudentProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    rollNumber: {
      type: String,
      required: [true, "Roll number is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      uppercase: true,
      trim: true,
    },
    batchYear: {
      type: Number,
      required: [true, "Batch year is required"],
      min: 2000,
      max: 2100,
    },
    cgpa: {
      type: Number,
      required: [true, "CGPA is required"],
      min: [0, "CGPA cannot be negative"],
      max: [10, "CGPA cannot exceed 10"],
    },
    activeBacklogs: {
      type: Number,
      default: 0,
      min: 0,
    },
    skills: {
      type: [String],
      default: [],
      validate: {
        validator: (arr: string[]) => arr.length <= 25,
        message: "Skills list cannot exceed 25 items",
      },
    },
    resumeUrl: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    placementStatus: {
      type: String,
      enum: ["unplaced", "placed", "opted_out"],
      default: "unplaced",
    },
    placedCompanyName: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Compound index for eligibility filtering by department, batch, and CGPA
StudentProfileSchema.index({ department: 1, batchYear: 1, cgpa: -1 });

export const StudentProfile: Model<IStudentProfile> =
  models.StudentProfile ||
  model<IStudentProfile>("StudentProfile", StudentProfileSchema);
