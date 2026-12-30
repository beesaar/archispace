import { Router } from "express";
import {
  createProject,
  getMyProjects,
  getPublicProjects,
  getProjectById,
  updateProject,
  deleteProject,
} from "../controllers/projectController.js";
import { protect, optionalAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/", protect, createProject);
router.get("/my", protect, getMyProjects);
router.get("/", getPublicProjects);
router.get("/:id", optionalAuth, getProjectById);
router.put("/:id", protect, updateProject);
router.delete("/:id", protect, deleteProject);

export default router;
