import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface ICompanyProfile extends Document {
  userId: Types.ObjectId;
  companyName: string;
  industry: string;
  website?: string;
  location: string;
  description?: string;
  hrName: string;
  hrEmail: string;
  approvalStatus: ApprovalStatus;
  createdAt: Date;
  updatedAt: Date;
}

const CompanyProfileSchema = new Schema<ICompanyProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
    },
    industry: {
      type: String,
      required: [true, "Industry is required"],
      trim: true,
    },
    website: {
      type: String,
      trim: true,
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    hrName: {
      type: String,
      required: [true, "HR contact name is required"],
      trim: true,
    },
    hrEmail: {
      type: String,
      required: [true, "HR contact email is required"],
      lowercase: true,
      trim: true,
    },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

CompanyProfileSchema.index({ approvalStatus: 1, companyName: 1 });

export const CompanyProfile: Model<ICompanyProfile> =
  models.CompanyProfile ||
  model<ICompanyProfile>("CompanyProfile", CompanyProfileSchema);
