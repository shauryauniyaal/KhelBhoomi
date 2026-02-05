const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const auth = require("../middleware/auth");
const Achievement = require("../models/Achievement");
const User = require("../models/User");

// Configure multer for certificate uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../uploads/certificates");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "cert-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  // Accept image and PDF files
  if (
    file.mimetype.startsWith("image/") ||
    file.mimetype === "application/pdf"
  ) {
    cb(null, true);
  } else {
    cb(new Error("Only image and PDF files are allowed!"), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// @route   GET /api/achievements
// @desc    Get all achievements for current user
// @access  Private
router.get("/", auth, async (req, res) => {
  try {
    const achievements = await Achievement.find({ user: req.user.id }).sort({ achievement_date: -1 });
    res.json(achievements);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   GET /api/achievements/user/:id
// @desc    Get achievements by user ID
// @access  Public
router.get("/user/:id", async (req, res) => {
  try {
    const achievements = await Achievement.find({ user: req.params.id }).sort({ achievement_date: -1 });
    res.json(achievements);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   GET /api/achievements/:username
// @desc    Get achievements for a specific user
// @access  Private
router.get("/:username", auth, async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) {
        return res.status(404).json({ msg: "User not found" });
    }
    const achievements = await Achievement.find({ user: user._id }).sort({ achievement_date: -1 });
    res.json(achievements);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   POST /api/achievements
// @desc    Add a new achievement
// @access  Private
router.post("/", auth, upload.single("certificate"), async (req, res) => {
  try {
    const { title, achievement_date, tournament_name, venue, description } = req.body;
    
    const newAchievement = new Achievement({
      user: req.user.id,
      title,
      achievement_date,
      tournament_name,
      venue,
      description,
      certificate_url: req.file ? `/uploads/certificates/${req.file.filename}` : null
    });

    const achievement = await newAchievement.save();
    res.json(achievement);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

module.exports = router;
