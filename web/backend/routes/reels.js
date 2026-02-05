const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const Video = require("../models/Video");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Configure Multer for Video Uploads
const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../uploads/reels"); // Dedicated folder for reels? or shared? 'reels' is safer.
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "reel-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const videoFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("video/")) {
    cb(null, true);
  } else {
    cb(new Error("Only video files are allowed!"), false);
  }
};

const upload = multer({
  storage: videoStorage,
  fileFilter: videoFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
});

// GET /api/reels - Paginated list
router.get("/", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const skip = (page - 1) * limit;

    const reels = await Video.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("creator", "username full_name profile_picture user_role"); // Populate creator info

    res.json(reels);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server Error" });
  }
});

// POST /api/reels/upload - Upload new reel
router.post("/upload", auth, upload.single("video"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ msg: "No video uploaded" });
    }

    const { caption } = req.body;
    const url = `/uploads/reels/${req.file.filename}`;

    const newReel = new Video({
      url,
      caption,
      creator: req.user.id,
    });

    const reel = await newReel.save();
    res.json(reel);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server Error" });
  }
});

// POST /api/reels/:id/like - Increment like count
router.post("/:id/like", auth, async (req, res) => {
  try {
    const reel = await Video.findById(req.params.id);
    if (!reel) {
      return res.status(404).json({ msg: "Reel not found" });
    }

    // Check if the post has already been liked
    if (
      reel.likes.filter((like) => like.toString() === req.user.id).length > 0
    ) {
      // Get remove index
      const removeIndex = reel.likes
        .map((like) => like.toString())
        .indexOf(req.user.id);

      reel.likes.splice(removeIndex, 1);
    } else {
      reel.likes.unshift(req.user.id);
    }

    await reel.save();

    res.json(reel.likes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server Error" });
  }
});

module.exports = router;
