import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODELS_DIR = path.resolve(__dirname, "..", "uploads", "models");

const resolveSafePath = (storageKey) => {
  const safeKey = path.basename(String(storageKey || ""));
  if (!safeKey) {
    throw new Error("Invalid storage key");
  }
  const fullPath = path.resolve(MODELS_DIR, safeKey);
  if (!fullPath.startsWith(MODELS_DIR + path.sep)) {
    throw new Error("Invalid storage path");
  }
  return fullPath;
};

/**
 * Storage abstraction layer.
 * Phase 3 local implementation writes to server/uploads/models/.
 * Swap these 3 functions with Supabase Storage SDK calls for cloud deployment.
 */
export const saveModelFile = async (buffer, originalName) => {
  await fs.mkdir(MODELS_DIR, { recursive: true });

  const ext = path.extname(originalName || "").toLowerCase();
  const safeExt = ext === ".glb" || ext === ".gltf" ? ext : "";
  const storageKey = `${Date.now()}-${crypto.randomUUID()}${safeExt}`;
  const filePath = resolveSafePath(storageKey);

  await fs.writeFile(filePath, buffer);

  return { storageKey };
};

export const readModelFile = async (storageKey) => {
  const filePath = resolveSafePath(storageKey);
  return fs.readFile(filePath);
};

export const deleteModelFile = async (storageKey) => {
  if (!storageKey) return;

  try {
    const filePath = resolveSafePath(storageKey);
    await fs.unlink(filePath);
  } catch (error) {
    if (error?.code !== "ENOENT") {
      throw error;
    }
  }
};
