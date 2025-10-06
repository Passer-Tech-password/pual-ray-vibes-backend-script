// routes/images.js
const express = require("express");
const multer = require("multer");
const { v4: uuidv4 } = require("uuid");
const { db } = require("../utils/firebase");
const cloudinary = require("cloudinary").v2;
const nodemailer = require("nodemailer");
const auth = require("../middleware/auth");

const router = express.Router();

// Multer setup
const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB limit

// ===========================
// Admin: upload image
// ===========================
router.post("/upload", auth, upload.single("image"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const uniqueId = uuidv4();

    // Upload to Cloudinary
    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "photography_site",
          public_id: uniqueId,
          resource_type: "image",
        },
        (error, result) => (error ? reject(error) : resolve(result))
      );
      stream.end(req.file.buffer);
    });

    // Save metadata to Firestore
    const doc = {
      uid: uniqueId,
      public_id: uploadResult.public_id,
      url: uploadResult.secure_url,
      width: uploadResult.width,
      height: uploadResult.height,
      format: uploadResult.format,
      createdAt: new Date(),
      originalName: req.file.originalname,
    };

    const ref = await db.collection("images").add(doc);

    res.json({
      ok: true,
      id: ref.id,
      uid: uniqueId,
      url: uploadResult.secure_url,
    });
  } catch (err) {
    next(err);
  }
});

// ===========================
// Admin: delete image
// ===========================
router.delete("/delete/:identifier", auth, async (req, res, next) => {
  try {
    const identifier = req.params.identifier;

    // Try Firestore document ID
    let docRef = db.collection("images").doc(identifier);
    let docSnap = await docRef.get();

    if (!docSnap.exists) {
      // Try UID
      const q = await db
        .collection("images")
        .where("uid", "==", identifier)
        .limit(1)
        .get();
      if (q.empty) return res.status(404).json({ error: "Image not found" });
      docRef = q.docs[0].ref;
      docSnap = q.docs[0];
    }

    const data = docSnap.data();

    // Remove from Cloudinary
    if (data && data.public_id) {
      await cloudinary.uploader.destroy(data.public_id, {
        resource_type: "image",
      });
    }

    // Remove Firestore entry
    await docRef.delete();

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ===========================
// Public: share photo via email
// ===========================
router.post("/share", async (req, res) => {
  try {
    const { imageId, toEmail, fromName } = req.body;

    if (!imageId || !toEmail || !fromName) {
      return res.status(400).json({ error: "Missing fields" });
    }

    // Get the image data from Firestore
    const q = await db
      .collection("images")
      .where("uid", "==", imageId)
      .limit(1)
      .get();
    if (q.empty) return res.status(404).json({ error: "Image not found" });

    const image = q.docs[0].data();

    // Send email with NodeMailer
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const mailOptions = {
      from: `"${fromName}" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: `${fromName} shared a photo with you!`,
      html: `
        <h2>${fromName} shared a beautiful photo with you!</h2>
        <p>Click the link below to view it:</p>
        <a href="${image.url}" target="_blank">
          <img src="${image.url}" alt="Shared photo" style="max-width:600px; border-radius:10px;" />
        </a>
      `,
    };

    await transporter.sendMail(mailOptions);

    res.json({ ok: true, message: "Email sent successfully" });
  } catch (error) {
    console.error("Image route error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;
