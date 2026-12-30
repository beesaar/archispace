import mongoose from "mongoose";

export const PROJECT_CATEGORIES = [
  "Houses",
  "Apartments",
  "Interior designs",
  "Commercial buildings",
  "Other architectural designs",
];

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Project title is required"],
      trim: true,
      maxlength: [120, "Title cannot exceed 120 characters"],
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: PROJECT_CATEGORIES,
        message: "Invalid project category",
      },
    },
    visibility: {
      type: String,
      enum: {
        values: ["public", "private"],
        message: "Visibility must be public or private",
      },
      default: "public",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    processingStatus: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

const Project = mongoose.model("Project", projectSchema);

export default Project;
