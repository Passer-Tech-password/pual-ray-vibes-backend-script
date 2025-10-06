import express from "express";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import cloudinary from "../config/cloudinary.js";
import { CloudinaryStorage } from "multer-storage-cloudinary";

const router = express.Router();

// Configure multer storage
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "gallery",
    allowed_formats: ["jpg", "png", "jpeg"],
    transformation: [{ width: 1200, crop: "limit" }],
  },
});

const upload = multer({ storage });

// ────────────────
// 📥 Upload Image (Admin)
// ────────────────
router.post("/upload", upload.single("image"), async (req, res) => {
  try {
    const { apiKey } = req.body;
    if (apiKey !== process.env.ADMIN_API_KEY) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    const image = {
      id: uuidv4(),
      url: req.file.path,
      filename: req.file.filename,
      uploadedAt: new Date(),
    };

    res.status(200).json({ message: "Image uploaded successfully", image });
  } catch (err) {
    console.error("❌ Upload error:", err);
    res.status(500).json({ error: "Failed to upload image" });
  }
});

// ────────────────
// 🗑️ Delete Image (Admin)
// ────────────────
router.delete("/delete/:filename", async (req, res) => {
  try {
    const { apiKey } = req.body;
    if (apiKey !== process.env.ADMIN_API_KEY) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    const { filename } = req.params;
    await cloudinary.uploader.destroy(`gallery/${filename}`);
    res.status(200).json({ message: "Image deleted successfully" });
  } catch (err) {
    console.error("❌ Delete error:", err);
    res.status(500).json({ error: "Failed to delete image" });
  }
});

// ────────────────
// 🌍 Get All Images (Public Gallery)
// ────────────────
router.get("/", async (req, res) => {
  try {
    const result = await cloudinary.api.resources({
      type: "upload",
      prefix: "gallery/",
      max_results: 50,
    });

    res.status(200).json(
      result.resources.map(r => ({
        url: r.secure_url,
        filename: r.public_id.replace("gallery/", ""),
      }))
    );
  } catch (err) {
    console.error("❌ Gallery fetch error:", err);
    res.status(500).json({ error: "Failed to load gallery" });
  }
});

// ────────────────
// 🔗 Share Image Link
// ────────────────
router.get("/share/:filename", async (req, res) => {
  const { filename } = req.params;
  const shareLink = `${process.env.FRONTEND_BASE_URL}/gallery/${filename}`;
  res.json({ shareLink });
});

export default router;
