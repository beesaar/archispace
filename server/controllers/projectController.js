import mongoose from "mongoose";
import Project from "../models/Project.js";

export const createProject = async (req, res, next) => {
  try {
    const { title, description, category, visibility } = req.body;

    if (!title?.trim() || !category) {
      return res
        .status(400)
        .json({ message: "Title and category are required" });
    }

    const project = await Project.create({
      title: title.trim(),
      description: typeof description === "string" ? description.trim() : "",
      category,
      visibility: visibility ?? "public",
      owner: req.user._id,
    });

    await project.populate("owner", "name");

    return res.status(201).json({ project });
  } catch (error) {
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
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(id).populate("owner", "name bio");

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const isOwner =
      req.user && project.owner._id.toString() === req.user._id.toString();

    if (project.visibility === "private" && !isOwner) {
      return res.status(403).json({ message: "This project is private" });
    }

    return res.status(200).json({ project });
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

    await project.deleteOne();

    return res.status(200).json({ message: "Project deleted" });
  } catch (error) {
    next(error);
  }
};
