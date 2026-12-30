import path from "node:path";
import multer from "multer";

export const MAX_MODEL_FILE_SIZE = 25 * 1024 * 1024; // 25 MB
const ALLOWED_EXTENSIONS = new Set([".glb", ".gltf"]);

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    const error = new Error("Only .glb and .gltf 3D model files are allowed");
    error.statusCode = 400;
    return cb(error, false);
  }

  return cb(null, true);
};

export const uploadModel = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_MODEL_FILE_SIZE,
  },
  fileFilter,
});
