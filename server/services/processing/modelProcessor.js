import { NodeIO } from "@gltf-transform/core";
import Project from "../../models/Project.js";
import { readModelFile } from "../storageService.js";

const GLB_MAGIC_HEADER = 0x46546c67; // ASCII "glTF" in little-endian
const WARN_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const WARN_POLYGON_COUNT = 200000;
const HEAVY_POLYGON_COUNT = 500000;
const EXTERNAL_GLTF_ERROR =
  "Standalone .gltf files with external .bin or texture references are not supported. Please export as a self-contained .glb file.";

const isDataUri = (uri) => typeof uri === "string" && /^data:/i.test(uri.trim());

const roundToTwo = (value) => Number(value.toFixed(2));

const validateEmbeddedGltfJson = (buffer) => {
  let json;

  try {
    json = JSON.parse(buffer.toString("utf8"));
  } catch {
    throw new Error(
      "The .gltf file is not valid JSON or could not be decoded as UTF-8."
    );
  }

  if (!json || typeof json !== "object" || !json.asset?.version) {
    throw new Error("The .gltf file is missing required glTF asset metadata.");
  }

  const buffers = Array.isArray(json.buffers) ? json.buffers : [];
  for (const buf of buffers) {
    if (buf?.uri && !isDataUri(buf.uri)) {
      throw new Error(EXTERNAL_GLTF_ERROR);
    }
  }

  const images = Array.isArray(json.images) ? json.images : [];
  for (const img of images) {
    if (img?.uri && !isDataUri(img.uri)) {
      throw new Error(EXTERNAL_GLTF_ERROR);
    }
  }

  return json;
};

const extractDocumentMetadata = (document) => {
  const root = document.getRoot();
  const meshes = root.listMeshes();
  const nodes = root.listNodes();
  const materials = root.listMaterials();

  let vertexCount = 0;
  let polygonCount = 0;
  let hasBounds = false;

  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];

  for (const mesh of meshes) {
    for (const primitive of mesh.listPrimitives()) {
      const position = primitive.getAttribute("POSITION");
      if (!position) continue;

      const posCount = position.getCount();
      vertexCount += posCount;

      const indices = primitive.getIndices();
      const elementCount = indices ? indices.getCount() : posCount;
      const mode = primitive.getMode();

      if (mode === 4) {
        // TRIANGLES
        polygonCount += Math.floor(elementCount / 3);
      } else if ((mode === 5 || mode === 6) && elementCount >= 3) {
        // TRIANGLE_STRIP or TRIANGLE_FAN
        polygonCount += elementCount - 2;
      }

      const primMin = position.getMin([0, 0, 0]);
      const primMax = position.getMax([0, 0, 0]);

      if (
        primMin.length === 3 &&
        primMax.length === 3 &&
        primMin.every(Number.isFinite) &&
        primMax.every(Number.isFinite)
      ) {
        hasBounds = true;
        for (let i = 0; i < 3; i += 1) {
          if (primMin[i] < min[i]) min[i] = primMin[i];
          if (primMax[i] > max[i]) max[i] = primMax[i];
        }
      }
    }
  }

  const boundingBox = hasBounds
    ? {
        width: roundToTwo(Math.max(0, max[0] - min[0])),
        height: roundToTwo(Math.max(0, max[1] - min[1])),
        depth: roundToTwo(Math.max(0, max[2] - min[2])),
      }
    : { width: 0, height: 0, depth: 0 };

  return {
    polygonCount,
    vertexCount,
    meshCount: meshes.length,
    nodeCount: nodes.length,
    materialCount: materials.length,
    boundingBox,
  };
};

const assessBrowserReadiness = (fileSize, polygonCount) => {
  const warnings = [];
  let status = "optimal";

  if (fileSize > WARN_FILE_SIZE_BYTES) {
    const sizeMb = (fileSize / (1024 * 1024)).toFixed(1);
    warnings.push(
      `File size is ${sizeMb} MB (above 15 MB target). Loading may be slow on mobile or limited connections.`
    );
    status = "warning";
  }

  if (polygonCount > HEAVY_POLYGON_COUNT) {
    warnings.push(
      `Polygon count is ${polygonCount.toLocaleString()} (exceeds 500,000). Model may be heavy for real-time browser rendering.`
    );
    status = "heavy";
  } else if (polygonCount > WARN_POLYGON_COUNT) {
    warnings.push(
      `Polygon count is ${polygonCount.toLocaleString()} (exceeds 200,000). Performance may dip on lower-end devices.`
    );
    if (status === "optimal") {
      status = "warning";
    }
  }

  return { status, warnings };
};

const toFriendlyErrorMessage = (error) => {
  const msg = error?.message || "";
  if (
    msg === EXTERNAL_GLTF_ERROR ||
    msg.includes("GLB") ||
    msg.includes(".gltf") ||
    msg.includes("glTF")
  ) {
    return msg;
  }
  return "Failed to parse the 3D model file. Ensure it is a valid, uncorrupted .glb or self-contained .gltf asset.";
};

export const processUploadedModel = async (projectId) => {
  let project;

  try {
    project = await Project.findById(projectId);
    if (!project || !project.modelFile?.storageKey) {
      return;
    }

    project.processingStatus = "processing";
    project.processingError = "";
    await project.save();

    const buffer = await readModelFile(project.modelFile.storageKey);
    const format = project.modelFile.format;
    const io = new NodeIO();

    let document;

    if (format === "glb") {
      if (buffer.length < 12 || buffer.readUInt32LE(0) !== GLB_MAGIC_HEADER) {
        throw new Error(
          "Invalid .glb file header. The file is corrupted or not a binary glTF asset."
        );
      }
      const bytes = new Uint8Array(
        buffer.buffer,
        buffer.byteOffset,
        buffer.byteLength
      );
      document = await io.readBinary(bytes);
    } else if (format === "gltf") {
      const json = validateEmbeddedGltfJson(buffer);
      document = await io.readJSON({ json, resources: {} });
    } else {
      throw new Error("Unsupported 3D model format.");
    }

    const metadata = extractDocumentMetadata(document);
    const browserReadiness = assessBrowserReadiness(
      project.modelFile.fileSize || buffer.length,
      metadata.polygonCount
    );

    project.metadata = metadata;
    project.browserReadiness = browserReadiness;
    project.processingStatus = "completed";
    project.processingError = "";
    await project.save();
  } catch (error) {
    console.error(`Model processing failed for ${projectId}:`, error.message);

    try {
      await Project.findByIdAndUpdate(projectId, {
        processingStatus: "failed",
        processingError: toFriendlyErrorMessage(error),
      });
    } catch (updateError) {
      console.error(
        `Failed to record processing error for ${projectId}:`,
        updateError.message
      );
    }
  }
};
