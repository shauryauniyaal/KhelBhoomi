const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const User = require("../models/User");

// @route   GET /api/users/me
// @desc    Get current user profile
// @access  Private
router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   PUT /api/users/me
// @desc    Update current user profile
// @access  Private
router.put("/me", auth, async (req, res) => {
  const { full_name, bio, avatar, location, sports_interests, stats } = req.body;

  // Build user object
  const userFields = {};
  if (full_name) userFields.full_name = full_name;
  if (bio) userFields.bio = bio;
  if (avatar) userFields.avatar = avatar;
  if (location) userFields.location = location;
  if (sports_interests) userFields.sports_interests = sports_interests;
  if (stats) userFields.stats = stats;

  try {
    let user = await User.findById(req.user.id);

    if (!user) return res.status(404).json({ msg: "User not found" });

    user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: userFields },
      { new: true }
    ).select("-password");

    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   GET /api/users/search
// @desc    Search users
// @access  Public
router.get("/search", async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json([]);

    const users = await User.find({
      $or: [
        { username: { $regex: q, $options: "i" } },
        { full_name: { $regex: q, $options: "i" } },
      ],
    }).select("-password");

    res.json(users);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   GET /api/users/trending
// @desc    Get trending users
// @access  Public
router.get("/trending", async (req, res) => {
  try {
    const users = await User.find({ role: "athlete" })
      .select("-password")
      .limit(4);
    res.json(users);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   GET /api/users/:username
// @desc    Get user profile by username
// @access  Private
router.get("/:username", auth, async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username }).select("-password");
    if (!user) return res.status(404).json({ msg: "User not found" });
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   PUT /api/users/follow/:id
// @desc    Follow a user
// @access  Private
router.put("/follow/:id", auth, async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ msg: "You cannot follow yourself" });
    }
    const userToFollow = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user.id);

    if (!userToFollow) return res.status(404).json({ msg: "User not found" });

    if (userToFollow.followers.includes(req.user.id)) {
      return res.status(400).json({ msg: "You already follow this user" });
    }

    await userToFollow.updateOne({ $push: { followers: req.user.id } });
    await currentUser.updateOne({ $push: { following: req.params.id } });

    res.json({ msg: "User followed" });
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   PUT /api/users/unfollow/:id
// @desc    Unfollow a user
// @access  Private
router.put("/unfollow/:id", auth, async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ msg: "You cannot unfollow yourself" });
    }
    const userToUnfollow = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user.id);

    if (!userToUnfollow) return res.status(404).json({ msg: "User not found" });

    if (!userToUnfollow.followers.includes(req.user.id)) {
      return res.status(400).json({ msg: "You do not follow this user" });
    }

    await userToUnfollow.updateOne({ $pull: { followers: req.user.id } });
    await currentUser.updateOne({ $pull: { following: req.params.id } });

    res.json({ msg: "User unfollowed" });
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route   POST /api/users/rate/:id
// @desc    Rate a user
// @access  Private
router.post("/rate/:id", auth, async (req, res) => {
  try {
    const { rating } = req.body;
    const userToRate = await User.findById(req.params.id);

    if (!userToRate) return res.status(404).json({ msg: "User not found" });

    // Simple average calculation
    const currentRating = userToRate.rating || 0;
    const currentCount = userToRate.ratingCount || 0;
    
    const newCount = currentCount + 1;
    const newRating = ((currentRating * currentCount) + rating) / newCount;

    await userToRate.updateOne({ rating: newRating, ratingCount: newCount });

    res.json({ rating: newRating, ratingCount: newCount });
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

module.exports = router;
