import { Router } from "express";
import {
  createProject,
  uploadProjectModel,
  getMyProjects,
  getPublicProjects,
  getProjectById,
  getProjectStatus,
  getProjectModelFile,
  updateProject,
  deleteProject,
} from "../controllers/projectController.js";
import { protect, optionalAuth } from "../middleware/authMiddleware.js";
import { uploadModel } from "../config/upload.js";

const router = Router();

router.post("/", protect, uploadModel.single("model"), createProject);
router.get("/my", protect, getMyProjects);
router.get("/", getPublicProjects);
router.post(
  "/:id/model",
  protect,
  uploadModel.single("model"),
  uploadProjectModel
);
router.get("/:id/status", optionalAuth, getProjectStatus);
router.get("/:id/model", optionalAuth, getProjectModelFile);
router.get("/:id", optionalAuth, getProjectById);
router.put("/:id", protect, updateProject);
router.delete("/:id", protect, deleteProject);

export default router;
