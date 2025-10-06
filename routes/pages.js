// routes/pages.js
const express = require("express");
const router = express.Router();
const { db } = require("../utils/firebase");
const { sendMail } = require("../utils/mailer");

// Get Home page content
router.get("/home", async (req, res, next) => {
  try {
    const doc = await db.collection("pages").doc("home").get();
    res.json(doc.exists ? doc.data() : { title: "Home", content: "" });
  } catch (err) {
    next(err);
  }
});

// Get About page content
router.get("/about", async (req, res, next) => {
  try {
    const doc = await db.collection("pages").doc("about").get();
    res.json(doc.exists ? doc.data() : { title: "About", content: "" });
  } catch (err) {
    next(err);
  }
});

// Contact form (sends email via nodemailer and optionally stores message)
router.post("/contact", async (req, res, next) => {
  try {
    const { name, email, message } = req.body;
    if (!name || !email || !message)
      return res.status(400).json({ error: "Missing fields" });

    // store message
    await db
      .collection("contacts")
      .add({ name, email, message, createdAt: new Date() });

    // send email
    await sendMail({
      to: process.env.SMTP_USER,
      subject: `Contact form: ${name}`,
      text: `From: ${name} <${email}>\n\n${message}`,
    });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Gallery page: return list of images from Firestore
router.get("/gallery", async (req, res, next) => {
  try {
    const snap = await db
      .collection("images")
      .orderBy("createdAt", "desc")
      .get();
    const images = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    res.json({ images });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
