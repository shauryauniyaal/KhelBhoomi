const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const Post = require("../models/Post");
const User = require("../models/User");
const axios = require("axios");
const path = require("path");
const fs = require("fs");
const FormData = require("form-data");

// Helper to trigger inference asynchronously
const triggerInference = async (postId, videoUrl, sportsTags) => {
  if (!videoUrl || !sportsTags || sportsTags.length === 0) return;

  const sportsTag = sportsTags[0].toLowerCase();
  let endpoint = "";
  if (sportsTag === 'football-juggling') endpoint = 'football-juggling';
  else if (sportsTag === 'hockey') endpoint = 'hockey';
  else if (sportsTag === 'volleyball') endpoint = 'volleyball';
  else if (sportsTag === 'plank') endpoint = 'plank';
  else if (sportsTag === 'pullups') endpoint = 'pullups';
  else if (sportsTag === 'pushups') endpoint = 'pushups';
  else if (sportsTag === 'situps') endpoint = 'situps';
  else if (sportsTag === 'squats') endpoint = 'squats';
  else if (sportsTag === 'vertical-jump') endpoint = 'vertical-jump';
  else if (sportsTag === 'height-measurement') endpoint = 'height-measurement';
  else if (sportsTag === 'medicine-ball') endpoint = 'medicine-ball';
  else if (sportsTag === 'shuttle-run') endpoint = 'shuttle-run';
  else return; // Unknown tag

  // Construct absolute path for the video
  const relativePath = videoUrl.replace(/^\//, ""); // remove leading slash
  const videoPath = path.join(__dirname, "..", relativePath);

  console.log(`Triggering inference for Post ${postId} on ${endpoint}`);

  try {
    const form = new FormData();
    form.append("video", fs.createReadStream(videoPath));

    const flaskUrl = `https://vr30zp91-3000.inc1.devtunnels.ms/analyze/${endpoint}`;

    // Request file stream from Python
    const response = await axios.post(flaskUrl, form, {
      headers: { ...form.getHeaders() },
      responseType: "stream",
    });

    // Prepare to save the output file
    const timestamp = Date.now();
    const outputFilename = `output_${endpoint}_${timestamp}.mp4`;
    const destinationPath = path.join(
      __dirname,
      "../uploads/videos",
      outputFilename
    );

    // Ensure directory exists
    if (!fs.existsSync(path.dirname(destinationPath))) {
      fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
    }

    const writer = fs.createWriteStream(destinationPath);
    response.data.pipe(writer);

    writer.on("finish", async () => {
      console.log(`Output saved to: ${destinationPath}`);
      const outputVideoUrl = `/uploads/videos/${outputFilename}`;

      // Extract stats from headers if available, or default to null
      // Note: Sending complex JSON in headers is tricky, usually we'd make a separate call or use multipart response.
      // For now, we'll assume stats are passed in a custom header 'x-analysis-stats' as JSON string
      let analysisStats = null;
      if (response.headers["x-analysis-stats"]) {
        try {
          analysisStats = JSON.parse(response.headers["x-analysis-stats"]);
        } catch (e) {
          console.error("Failed to parse stats header", e);
        }
      }

      // Update Post
      const updatedPost = await Post.findByIdAndUpdate(
        postId,
        {
          output_video_url: outputVideoUrl,
          analysis_stats: analysisStats,
        },
        { new: true }
      );

      console.log(
        `Inference complete for Post ${postId}. DB Updated: ${!!updatedPost}`
      );
    });

    writer.on("error", (err) => {
      console.error(`File write failed for Post ${postId}:`, err.message);
    });
  } catch (error) {
    console.error(`Inference failed for Post ${postId}:`, error.message);
  }
};

// Helper to format post for frontend
const formatPost = (post) => {
  return {
    _id: post._id,
    user: {
      _id: post.user._id,
      username: post.user.username,
      full_name: post.user.full_name,
      role: post.user.role,
      avatar: "https://github.com/shadcn.png", // Placeholder
    },
    username: post.user.username,
    user_role: post.user.role,
    content: post.content,
    image_url: post.image_url,
    video_url: post.video_url,
    output_video_url: post.output_video_url,
    analysis_stats: post.analysis_stats,
    sports_tags: post.sports_tags,
    is_tournament_entry: post.is_tournament_entry,
    achievement: post.achievement,
    likes: post.likes,
    comments: post.comments.map((comment) => ({
      ...comment.toObject(),
      username: comment.user ? comment.user.username : "Unknown", // Populate logic needed if not populated
      user: comment.user
        ? {
            _id: comment.user._id,
            username: comment.user.username,
            full_name: comment.user.full_name,
            role: comment.user.role,
            avatar: "https://github.com/shadcn.png",
          }
        : null,
    })),
    created_at: post.createdAt,
  };
};

// @route   GET /api/posts
// @desc    Get all posts
// @access  Public
router.get("/", async (req, res) => {
  try {
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .populate("user", ["username", "full_name", "role"])
      .populate("achievement")
      .populate({
        path: "comments.user",
        select: "username full_name role",
      })
      .populate({
        path: "comments.replies.user",
        select: "username full_name role",
      });

    res.json(posts.map(formatPost));
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   GET /api/posts/:id
// @desc    Get post by ID
// @access  Public
router.get("/:id", async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate("user", ["username", "full_name", "role"])
      .populate("achievement")
      .populate({
        path: "comments.user",
        select: "username full_name role",
      });

    if (!post) {
      return res.status(404).json({ msg: "Post not found" });
    }

    res.json(formatPost(post));
  } catch (err) {
    console.error(err.message);
    if (err.kind === "ObjectId") {
      return res.status(404).json({ msg: "Post not found" });
    }
    res.status(500).send("Server Error");
  }
});

// @route   GET /api/posts/user/:id
// @desc    Get posts by user ID
// @access  Public
router.get("/user/:id", async (req, res) => {
  try {
    const posts = await Post.find({ user: req.params.id })
      .sort({ createdAt: -1 })
      .populate("user", ["username", "full_name", "role"])
      .populate("achievement")
      .populate({
        path: "comments.user",
        select: "username full_name role",
      });
    res.json(posts.map(formatPost));
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   POST /api/posts
// @desc    Create a post
// @access  Private
router.post("/", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    const newPost = new Post({
      content: req.body.content,
      image_url: req.body.image_url,
      video_url: req.body.video_url,
      output_video_url: req.body.output_video_url,
      analysis_stats: req.body.analysis_stats,
      sports_tags: req.body.sports_tags,
      achievement: req.body.achievement,
      user: req.user.id,
    });

    const post = await newPost.save();

    // Trigger inference asynchronously if it's a video post with sports tags
    if (
      req.body.video_url &&
      req.body.sports_tags &&
      req.body.sports_tags.length > 0
    ) {
      triggerInference(post._id, req.body.video_url, req.body.sports_tags);
    }

    // Populate user for the response
    await post.populate("user", ["username", "full_name", "role"]);
    await post.populate("achievement");

    res.json(formatPost(post));
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   POST /api/posts/:postId/like
// @desc    Like/Unlike a post
// @access  Private
router.post("/:postId/like", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ msg: "Post not found" });

    // Check if the post has already been liked
    if (
      post.likes.filter((like) => like.toString() === req.user.id).length > 0
    ) {
      // Unlike
      const removeIndex = post.likes
        .map((like) => like.toString())
        .indexOf(req.user.id);
      post.likes.splice(removeIndex, 1);
    } else {
      // Like
      post.likes.unshift(req.user.id);
    }

    await post.save();

    const isLiked = post.likes.some((id) => id.toString() === req.user.id);
    res.json({ likes: post.likes, isLiked });
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   POST /api/posts/:postId/comments
// @desc    Add a comment to a post
// @access  Private
router.post("/:postId/comments", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ msg: "Post not found" });

    const newComment = {
      text: req.body.text,
      user: req.user.id,
    };

    post.comments.unshift(newComment);
    await post.save();

    const addedComment = post.comments[0];
    const commentObj = addedComment.toObject();
    commentObj.user = {
      _id: user._id,
      username: user.username,
      full_name: user.full_name,
      avatar: "https://github.com/shadcn.png",
      role: user.role,
    };
    commentObj.username = user.username;

    res.json(commentObj);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   DELETE /api/posts/:postId/comments/:commentId
// @desc    Delete a comment
// @access  Private
router.delete("/:postId/comments/:commentId", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ msg: "Post not found" });

    // Pull out comment
    const comment = post.comments.find(
      (comment) => comment.id === req.params.commentId
    );
    if (!comment) return res.status(404).json({ msg: "Comment not found" });

    // Check user
    if (comment.user.toString() !== req.user.id) {
      return res.status(401).json({ msg: "User not authorized" });
    }

    // Get remove index
    const removeIndex = post.comments
      .map((comment) => comment.id)
      .indexOf(req.params.commentId);
    post.comments.splice(removeIndex, 1);

    await post.save();
    res.json({ msg: "Comment deleted successfully" });
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   POST /api/posts/:postId/comments/:commentId/replies
// @desc    Reply to a comment
// @access  Private
router.post("/:postId/comments/:commentId/replies", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ msg: "Post not found" });

    const comment = post.comments.find((c) => c.id === req.params.commentId);
    if (!comment) return res.status(404).json({ msg: "Comment not found" });

    const newReply = {
      text: req.body.text,
      user: req.user.id,
    };

    comment.replies.push(newReply);
    await post.save();

    const addedReply = comment.replies[comment.replies.length - 1];
    const replyObj = addedReply.toObject();
    replyObj.user = {
      _id: user._id,
      username: user.username,
      full_name: user.full_name,
      avatar: "https://github.com/shadcn.png",
      role: user.role,
    };
    replyObj.username = user.username;

    res.json(replyObj);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   DELETE /api/posts/:postId
// @desc    Delete a post
// @access  Private
router.delete("/:postId", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ msg: "Post not found" });

    // Check user
    if (post.user.toString() !== req.user.id) {
      return res.status(401).json({ msg: "User not authorized" });
    }

    await post.deleteOne();
    res.json({ msg: "Post removed" });
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   POST /api/posts/:postId/comments/:commentId/like
// @desc    Like/Unlike a comment
// @access  Private
router.post("/:postId/comments/:commentId/like", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ msg: "Post not found" });

    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ msg: "Comment not found" });

    // Check if the comment has already been liked
    if (
      comment.likes.filter((like) => like.toString() === req.user.id).length > 0
    ) {
      // Unlike
      const removeIndex = comment.likes
        .map((like) => like.toString())
        .indexOf(req.user.id);
      comment.likes.splice(removeIndex, 1);
    } else {
      // Like
      comment.likes.unshift(req.user.id);
    }

    await post.save();

    // Return the updated likes array formatted as strings (or however frontend expects it)
    // Frontend expects response.data.likes
    res.json({ likes: comment.likes });
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   POST /api/posts/:postId/comments/:commentId/replies/:replyId/like
// @desc    Like/Unlike a reply
// @access  Private
router.post(
  "/:postId/comments/:commentId/replies/:replyId/like",
  auth,
  async (req, res) => {
    try {
      const post = await Post.findById(req.params.postId);
      if (!post) return res.status(404).json({ msg: "Post not found" });

      const comment = post.comments.id(req.params.commentId);
      if (!comment) return res.status(404).json({ msg: "Comment not found" });

      const reply = comment.replies.id(req.params.replyId);
      if (!reply) return res.status(404).json({ msg: "Reply not found" });

      // Check if the reply has already been liked
      if (
        reply.likes.filter((like) => like.toString() === req.user.id).length > 0
      ) {
        // Unlike
        const removeIndex = reply.likes
          .map((like) => like.toString())
          .indexOf(req.user.id);
        reply.likes.splice(removeIndex, 1);
      } else {
        // Like
        reply.likes.unshift(req.user.id);
      }

      await post.save();
      res.json({ likes: reply.likes });
    } catch (err) {
      console.error(err.message);
      res.status(500).send("Server Error");
    }
  }
);

// @route   POST /api/posts/:postId/comments/:commentId/replies/:replyId/replies
// @desc    Reply to a reply (Nested Reply)
// @access  Private
router.post(
  "/:postId/comments/:commentId/replies/:replyId/replies",
  auth,
  async (req, res) => {
    try {
      const user = await User.findById(req.user.id).select("-password");
      const post = await Post.findById(req.params.postId);
      if (!post) return res.status(404).json({ msg: "Post not found" });

      const comment = post.comments.id(req.params.commentId);
      if (!comment) return res.status(404).json({ msg: "Comment not found" });

      const reply = comment.replies.id(req.params.replyId);
      if (!reply) return res.status(404).json({ msg: "Reply not found" });

      const newNestedReply = {
        text: req.body.text,
        user: req.user.id,
      };

      reply.replies.push(newNestedReply);
      await post.save();

      const addedNestedReply = reply.replies[reply.replies.length - 1];
      const replyObj = addedNestedReply.toObject();
      replyObj.user = {
        _id: user._id,
        username: user.username,
        full_name: user.full_name,
        avatar: "https://github.com/shadcn.png",
        role: user.role,
      };
      replyObj.username = user.username;

      res.json(replyObj);
    } catch (err) {
      console.error(err.message);
      res.status(500).send("Server Error");
    }
  }
);

// @route   POST /api/posts/:postId/comments/:commentId/replies/:replyId/replies/:nestedReplyId/like
// @desc    Like/Unlike a nested reply
// @access  Private
router.post(
  "/:postId/comments/:commentId/replies/:replyId/replies/:nestedReplyId/like",
  auth,
  async (req, res) => {
    try {
      const post = await Post.findById(req.params.postId);
      if (!post) return res.status(404).json({ msg: "Post not found" });

      const comment = post.comments.id(req.params.commentId);
      if (!comment) return res.status(404).json({ msg: "Comment not found" });

      const reply = comment.replies.id(req.params.replyId);
      if (!reply) return res.status(404).json({ msg: "Reply not found" });

      const nestedReply = reply.replies.id(req.params.nestedReplyId);
      if (!nestedReply)
        return res.status(404).json({ msg: "Nested reply not found" });

      // Check if the nested reply has already been liked
      if (
        nestedReply.likes.filter((like) => like.toString() === req.user.id)
          .length > 0
      ) {
        // Unlike
        const removeIndex = nestedReply.likes
          .map((like) => like.toString())
          .indexOf(req.user.id);
        nestedReply.likes.splice(removeIndex, 1);
      } else {
        // Like
        nestedReply.likes.unshift(req.user.id);
      }

      await post.save();
      res.json({ likes: nestedReply.likes });
    } catch (err) {
      console.error(err.message);
      res.status(500).send("Server Error");
    }
  }
);

// @route   DELETE /api/posts/:postId/comments/:commentId/replies/:replyId
// @desc    Delete a reply
// @access  Private
router.delete(
  "/:postId/comments/:commentId/replies/:replyId",
  auth,
  async (req, res) => {
    try {
      const post = await Post.findById(req.params.postId);
      if (!post) return res.status(404).json({ msg: "Post not found" });

      const comment = post.comments.id(req.params.commentId);
      if (!comment) return res.status(404).json({ msg: "Comment not found" });

      const reply = comment.replies.id(req.params.replyId);
      if (!reply) return res.status(404).json({ msg: "Reply not found" });

      // Check user
      if (reply.user.toString() !== req.user.id) {
        return res.status(401).json({ msg: "User not authorized" });
      }

      // Remove reply
      reply.deleteOne();

      await post.save();
      res.json({ msg: "Reply deleted" });
    } catch (err) {
      console.error(err.message);
      res.status(500).send("Server Error");
    }
  }
);

// @route   DELETE /api/posts/:postId/comments/:commentId/replies/:replyId/replies/:nestedReplyId
// @desc    Delete a nested reply
// @access  Private
router.delete(
  "/:postId/comments/:commentId/replies/:replyId/replies/:nestedReplyId",
  auth,
  async (req, res) => {
    try {
      const post = await Post.findById(req.params.postId);
      if (!post) return res.status(404).json({ msg: "Post not found" });

      const comment = post.comments.id(req.params.commentId);
      if (!comment) return res.status(404).json({ msg: "Comment not found" });

      const reply = comment.replies.id(req.params.replyId);
      if (!reply) return res.status(404).json({ msg: "Reply not found" });

      const nestedReply = reply.replies.id(req.params.nestedReplyId);
      if (!nestedReply)
        return res.status(404).json({ msg: "Nested reply not found" });

      // Check user
      if (nestedReply.user.toString() !== req.user.id) {
        return res.status(401).json({ msg: "User not authorized" });
      }

      // Remove nested reply
      nestedReply.deleteOne();

      await post.save();
      res.json({ msg: "Nested reply deleted" });
    } catch (err) {
      console.error(err.message);
      res.status(500).send("Server Error");
    }
  }
);

module.exports = router;
