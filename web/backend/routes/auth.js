const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Register User
router.post("/register", async (req, res) => {
  try {
    const { username, full_name, email, password, role, date_of_birth, sports } = req.body;

    // Check if user already exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: "User already exists" });
    }
    
    user = await User.findOne({ username });
    if (user) {
      return res.status(400).json({ message: "Username already taken" });
    }

    // Create new user
    user = new User({
      username,
      full_name,
      email,
      password,
      role: role || "fan",
      date_of_birth,
      sports_interests: sports || []
    });

    // Hash password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    await user.save();

    // Create JWT payload
    const payload = {
      user: {
        id: user.id,
        role: user.role,
      },
    };

    // Sign token
    jwt.sign(
      payload,
      process.env.JWT_SECRET || "secret",
      { expiresIn: "1h" },
      (err, token) => {
        if (err) throw err;
        res.json({ access_token: token, user: { id: user.id, username: user.username, full_name: user.full_name, email: user.email, role: user.role } });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error");
  }
});

// Login User
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body; // Or username? Frontend usually sends email/password or username/password.
    // Let's assume email for now, or check if it's username.
    // The mock used username.
    // Let's support both or check what frontend sends.
    // Mock: const { username, password } = req.body;
    
    // I'll check for username first since mock used it.
    let user;
    if (email && email.includes('@')) {
        user = await User.findOne({ email });
    } else {
        // If the field is named 'username' in body
        const username = req.body.username || email; 
        user = await User.findOne({ username });
    }

    if (!user) {
      return res.status(400).json({ message: "Invalid Credentials" });
    }

    // Validate password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid Credentials" });
    }

    // Create JWT payload
    const payload = {
      user: {
        id: user.id,
        role: user.role,
      },
    };

    // Sign token
    jwt.sign(
      payload,
      process.env.JWT_SECRET || "secret",
      { expiresIn: "1h" },
      (err, token) => {
        if (err) throw err;
        res.json({ access_token: token, user: { id: user.id, username: user.username, full_name: user.full_name, email: user.email, role: user.role } });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error");
  }
});

// Get Current User
router.get("/me", async (req, res) => {
  try {
    // Get token from header
    const token = req.header("x-auth-token");

    // Check if not token
    if (!token) {
      return res.status(401).json({ msg: "No token, authorization denied" });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
    
    const user = await User.findById(decoded.user.id).select("-password");
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

module.exports = router;
