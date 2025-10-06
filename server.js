// server.js
import dotenv from "dotenv";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";

// Routes
import pagesRouter from "./routes/pages.js";
import imagesRouter from "./routes/images.js";
import galleryRoutes from "./routes/gallery.js";


// Middleware
import errorHandler from "./middleware/errorHandler.js";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// ────────────────
// 🧩 Middleware Setup
// ────────────────
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_BASE_URL || "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" })); // Handles large image data
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// ────────────────
// 🌍 Routes
// ────────────────
app.use("/api/pages", pagesRouter); // Public pages
app.use("/api/images", imagesRouter); // Admin + Gallery routes
app.use("/api/gallery", galleryRoutes);// Public gallery routes


// Health check endpoint
app.get("/health", (req, res) =>
  res.json({
    status: "✅ Server is running",
    time: new Date().toISOString(),
    firebase: !!process.env.FIREBASE_PROJECT_ID,
    cloudinary: !!process.env.CLOUDINARY_CLOUD_NAME,
  })
);

// ────────────────
// ⚠️ Error Handler (Keep last)
// ────────────────
app.use(errorHandler);

// ────────────────
// 🚀 Server Start
// ────────────────
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
