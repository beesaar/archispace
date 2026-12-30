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
    modelFile: {
      originalName: { type: String, default: "" },
      storageKey: { type: String, default: "" },
      format: { type: String, enum: ["glb", "gltf", ""], default: "" },
      fileSize: { type: Number, default: 0 },
    },
    metadata: {
      polygonCount: { type: Number, default: 0 },
      vertexCount: { type: Number, default: 0 },
      meshCount: { type: Number, default: 0 },
      nodeCount: { type: Number, default: 0 },
      materialCount: { type: Number, default: 0 },
      boundingBox: {
        width: { type: Number, default: 0 },
        height: { type: Number, default: 0 },
        depth: { type: Number, default: 0 },
      },
    },
    browserReadiness: {
      status: {
        type: String,
        enum: ["optimal", "warning", "heavy", "unknown"],
        default: "unknown",
      },
      warnings: {
        type: [String],
        default: [],
      },
    },
    processingError: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const Project = mongoose.model("Project", projectSchema);

export default Project;
