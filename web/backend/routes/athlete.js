const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const auth = require("../middleware/auth");
const Post = require("../models/Post");
const User = require("../models/User");

// Configure multer for video uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../uploads/videos");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "video-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("video/")) {
    cb(null, true);
  } else {
    cb(new Error("Only video files are allowed!"), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
});

// @route   POST /api/athlete/upload-video
// @desc    Upload a video for an athlete
// @access  Private (Athlete only)
router.post("/upload-video", auth, upload.single("video"), async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: "User not found" });

    if (user.role !== "athlete") {
      return res.status(403).json({ msg: "Only athletes can upload videos" });
    }

    const { sport, content } = req.body;

    if (!sport) {
      return res.status(400).json({ msg: "Sport is required" });
    }

    if (!req.file) {
      return res.status(400).json({ msg: "Video file is required" });
    }

    const videoUrl = `/uploads/videos/${req.file.filename}`;
    const { is_tournament_entry } = req.body;

    const newPost = new Post({
      user: req.user.id,
      content: content || `Check out my ${sport} skills!`,
      video_url: videoUrl,
      sports_tags: [sport],
      is_tournament_entry:
        is_tournament_entry === "true" || is_tournament_entry === true,
    });

    const post = await newPost.save();
    await post.populate("user", ["username", "full_name", "role"]);

    // Format for frontend
    const formattedPost = {
      _id: post._id,
      user: {
        _id: post.user._id,
        username: post.user.username,
        full_name: post.user.full_name,
        role: post.user.role,
        avatar: "https://github.com/shadcn.png",
      },
      username: post.user.username,
      user_role: post.user.role,
      content: post.content,
      image_url: post.image_url,
      video_url: post.video_url,
      sports_tags: post.sports_tags,
      is_tournament_entry: post.is_tournament_entry,
      likes: post.likes,
      comments: post.comments,
      created_at: post.createdAt,
    };

    res.json(formattedPost);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

module.exports = router;
