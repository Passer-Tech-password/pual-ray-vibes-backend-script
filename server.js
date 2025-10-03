import express from "express";
import multer from "multer";
import cors from "cors";
import path from "path";
import fs from "fs";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(
  cors({
    origin: "*", // allow all origins (GitHub Pages frontend)
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static("uploads")); // serve uploaded images

// Multer config for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

// =========================
// 📸 Upload image
// =========================
app.post("/upload", upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  res.json({
    success: true,
    filename: req.file.filename,
    url: `/uploads/${req.file.filename}`,
  });
});

// =========================
// 📸 Get all images
// =========================
app.get("/images", (req, res) => {
  fs.readdir("uploads", (err, files) => {
    if (err) return res.status(500).json({ error: "Failed to read uploads" });
    // return full URLs so frontend (GitHub Pages) can load images
    const urls = files.map(file => ({
      filename: file,
      url: `${req.protocol}://${req.get("host")}/uploads/${file}`,
    }));
    res.json(urls);
  });
});

// =========================
// 📸 Delete image
// =========================
app.delete("/delete/:filename", (req, res) => {
  const filePath = path.join("uploads", req.params.filename);

  fs.unlink(filePath, err => {
    if (err) return res.status(500).json({ error: "Failed to delete file" });
    res.json({ success: true, message: "Image deleted successfully" });
  });
});

// =========================
// 📧 Contact form + attachment
// =========================
app.post("/send", upload.single("attachment"), async (req, res) => {
  const { name, email, message } = req.body;
  const file = req.file;

  if (!name || !email || !message) {
    return res
      .status(400)
      .json({ success: false, error: "All fields required" });
  }

  try {
    // Transporter (Gmail SMTP or your provider)
    let transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    let mailOptions = {
      from: email,
      to: process.env.EMAIL_USER,
      subject: `📩 New Contact Form Message from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`,
      attachments: file
        ? [{ filename: file.originalname, path: file.path }]
        : [],
    };

    await transporter.sendMail(mailOptions);

    res.status(200).json({
      success: true,
      message: "Message sent successfully!",
      fileAttached: !!file,
    });
  } catch (error) {
    console.error("❌ Error sending email:", error);
    res.status(500).json({ success: false, error: "Failed to send message" });
  }
});

// =========================
// 🚀 Start server
// =========================
app.listen(PORT, () =>
  console.log(`🚀 Server running at http://localhost:${PORT}`)
);
