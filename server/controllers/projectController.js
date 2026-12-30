import path from "node:path";
import mongoose from "mongoose";
import Project from "../models/Project.js";
import {
  saveModelFile,
  readModelFile,
  deleteModelFile,
} from "../services/storageService.js";
import { processUploadedModel } from "../services/processing/modelProcessor.js";

const getModelFormat = (originalName) => {
  const ext = path.extname(originalName || "").toLowerCase();
  if (ext === ".glb") return "glb";
  if (ext === ".gltf") return "gltf";
  return "";
};

const emptyMetadata = () => ({
  polygonCount: 0,
  vertexCount: 0,
  meshCount: 0,
  nodeCount: 0,
  materialCount: 0,
  boundingBox: { width: 0, height: 0, depth: 0 },
});

const emptyReadiness = () => ({
  status: "unknown",
  warnings: [],
});

const triggerProcessing = (projectId) => {
  setImmediate(() => {
    processUploadedModel(projectId);
  });
};

const findAccessibleProject = async (id, user, res) => {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: "Invalid project ID" });
    return null;
  }

  const project = await Project.findById(id).populate("owner", "name bio");

  if (!project) {
    res.status(404).json({ message: "Project not found" });
    return null;
  }

  const isOwner =
    user && project.owner._id.toString() === user._id.toString();

  if (project.visibility === "private" && !isOwner) {
    res.status(403).json({ message: "This project is private" });
    return null;
  }

  return project;
};

export const createProject = async (req, res, next) => {
  let savedStorageKey = "";

  try {
    const { title, description, category, visibility } = req.body;

    if (!title?.trim() || !category) {
      return res
        .status(400)
        .json({ message: "Title and category are required" });
    }

    const projectData = {
      title: title.trim(),
      description: typeof description === "string" ? description.trim() : "",
      category,
      visibility: visibility ?? "public",
      owner: req.user._id,
      processingStatus: "pending",
    };

    if (req.file) {
      const { storageKey } = await saveModelFile(
        req.file.buffer,
        req.file.originalname
      );
      savedStorageKey = storageKey;

      projectData.modelFile = {
        originalName: req.file.originalname,
        storageKey,
        format: getModelFormat(req.file.originalname),
        fileSize: req.file.size,
      };
    }

    const project = await Project.create(projectData);
    await project.populate("owner", "name");

    if (req.file) {
      triggerProcessing(project._id);
    }

    return res.status(201).json({ project });
  } catch (error) {
    if (savedStorageKey) {
      await deleteModelFile(savedStorageKey).catch(() => {});
    }
    next(error);
  }
};

export const uploadProjectModel = async (req, res, next) => {
  let newStorageKey = "";

  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    if (!req.file) {
      return res
        .status(400)
        .json({ message: "Please attach a .glb or .gltf model file" });
    }

    const project = await Project.findById(id);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "Not authorized to upload a model for this project" });
    }

    const oldStorageKey = project.modelFile?.storageKey;
    const { storageKey } = await saveModelFile(
      req.file.buffer,
      req.file.originalname
    );
    newStorageKey = storageKey;

    project.modelFile = {
      originalName: req.file.originalname,
      storageKey,
      format: getModelFormat(req.file.originalname),
      fileSize: req.file.size,
    };
    project.metadata = emptyMetadata();
    project.browserReadiness = emptyReadiness();
    project.processingStatus = "pending";
    project.processingError = "";

    await project.save();
    await project.populate("owner", "name bio");

    if (oldStorageKey) {
      await deleteModelFile(oldStorageKey).catch(() => {});
    }

    triggerProcessing(project._id);

    return res.status(202).json({ project });
  } catch (error) {
    if (newStorageKey) {
      await deleteModelFile(newStorageKey).catch(() => {});
    }
    next(error);
  }
};

export const getMyProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({ projects });
  } catch (error) {
    next(error);
  }
};

export const getPublicProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ visibility: "public" })
      .populate("owner", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({ projects });
  } catch (error) {
    next(error);
  }
};

export const getProjectById = async (req, res, next) => {
  try {
    const project = await findAccessibleProject(req.params.id, req.user, res);
    if (!project) return;

    return res.status(200).json({ project });
  } catch (error) {
    next(error);
  }
};

export const getProjectStatus = async (req, res, next) => {
  try {
    const project = await findAccessibleProject(req.params.id, req.user, res);
    if (!project) return;

    return res.status(200).json({
      processingStatus: project.processingStatus,
      processingError: project.processingError,
      modelFile: project.modelFile,
      metadata: project.metadata,
      browserReadiness: project.browserReadiness,
    });
  } catch (error) {
    next(error);
  }
};

export const getProjectModelFile = async (req, res, next) => {
  try {
    const project = await findAccessibleProject(req.params.id, req.user, res);
    if (!project) return;

    const { storageKey, format, originalName } = project.modelFile || {};

    if (!storageKey) {
      return res
        .status(404)
        .json({ message: "No model file uploaded for this project" });
    }

    let buffer;
    try {
      buffer = await readModelFile(storageKey);
    } catch (err) {
      if (err?.code === "ENOENT") {
        return res
          .status(404)
          .json({ message: "Model file not found in storage" });
      }
      throw err;
    }

    const contentType =
      format === "gltf" ? "model/gltf+json" : "model/gltf-binary";
    const safeDownloadName = path
      .basename(originalName || `model.${format || "glb"}`)
      .replace(/["\r\n]/g, "");

    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Length", buffer.length);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${safeDownloadName}"`
    );
    return res.status(200).send(buffer);
  } catch (error) {
    next(error);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(id);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "Not authorized to update this project" });
    }

    const { title, description, category, visibility } = req.body;

    if (title !== undefined) project.title = title;
    if (description !== undefined) project.description = description;
    if (category !== undefined) project.category = category;
    if (visibility !== undefined) project.visibility = visibility;

    await project.save();
    await project.populate("owner", "name bio");

    return res.status(200).json({ project });
  } catch (error) {
    next(error);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(id);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "Not authorized to delete this project" });
    }

    const storageKey = project.modelFile?.storageKey;
    await project.deleteOne();

    if (storageKey) {
      await deleteModelFile(storageKey).catch((err) => {
        console.error(`Failed to delete model file ${storageKey}:`, err.message);
      });
    }

    return res.status(200).json({ message: "Project deleted" });
  } catch (error) {
    next(error);
  }
};
