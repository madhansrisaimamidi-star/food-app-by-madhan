const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AdminDetail = require("../models/AdminDetail");
const { protect } = require("../middleware/auth");

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET || "foodie_express_jwt_secret_key_2026", {
    expiresIn: "30d",
  });
};

// @route   POST /api/auth/register
// @desc    Register a new customer or admin
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, phone, address, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Please provide name, email, and password." });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: "An account with this email already exists." });
    }

    const assignedRole = role === "ADMIN" ? "ADMIN" : "CUSTOMER";

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      phone: phone || "",
      address: address || "Koramangala, Bengaluru",
      role: assignedRole,
    });

    if (assignedRole === "ADMIN") {
      await AdminDetail.create({
        user: user._id,
        department: "System Management",
        permissions: ["all"],
      });
    }

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      message: `Registration successful! Welcome to FoodieExpress, ${user.name}.`,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error during registration.", error: err.message });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Please provide email and password." });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const token = generateToken(user._id, user.role);

    res.json({
      success: true,
      message: "Login successful!",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error during login.", error: err.message });
  }
});

// @route   GET /api/auth/me
// @desc    Get currently logged in user profile
router.get("/me", protect, async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
router.put("/profile", protect, async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (address) user.address = address;

    const updated = await user.save();
    res.json({
      success: true,
      message: "Profile updated successfully.",
      user: updated,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Could not update profile.", error: err.message });
  }
});

module.exports = router;
