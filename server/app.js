import express from "express";
import cors from "cors";
import multer from "multer";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "ArchiSpace API is running",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/projects", projectRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ message: "File exceeds the maximum allowed size of 25 MB" });
    }
    return res.status(400).json({ message: err.message || "File upload error" });
  }

  if (err?.code === 11000) {
    return res
      .status(409)
      .json({ message: "An account with this email already exists" });
  }

  if (err?.name === "ValidationError") {
    const message = Object.values(err.errors)
      .map((item) => item.message)
      .join(", ");
    return res.status(400).json({ message });
  }

  const statusCode = err?.statusCode || 500;
  return res.status(statusCode).json({
    message: err?.message || "Internal server error",
  });
});

export default app;
