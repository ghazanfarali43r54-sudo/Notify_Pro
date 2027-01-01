
const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  googleLogin,
} = require("../controllers/authController");

const {
  validateRegister,
  validateLogin,
  validateGoogleLogin,
} = require("../validators/authValidator");

const { protect } = require("../middleware/authMiddleware");
const { rateLimit } = require("express-rate-limit");

// Registration: maximum 5 attempts per 15 minutes per IP
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // Time window: 15 minute (15 × 60 sec × 1000 = milliseconds)
  limit: 5,  // 15 minute mein ek IP se zyada se zyada 5 requests allowed
  standardHeaders: "draft-8", // Response headers mein limit ki info bhejo (draft-8 naye standard ka version hai)
  legacyHeaders: false,  // Limit cross hone par user ko yeh response milega
  message: {
    success: false,
    message: "Too many registration attempts. Please try again after 15 minutes.",
  },
});

// Login: maximum 10 attempts per 15 minutes per IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,  // 15 minute mein ek IP se zyada se zyada 10 requests allowed
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
});

// Google login: maximum 10 attempts per 15 minutes per IP
const googleLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many Google login attempts. Please try again later.",
  },
});

// Registration
router.post("/register", registerLimiter, validateRegister, registerUser);

// Login
router.post("/login", loginLimiter, validateLogin, loginUser);

//Google login
router.post("/google",googleLoginLimiter,validateGoogleLogin,googleLogin);

// Get logged-in user
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      companyName: req.user.companyName,
    },
  });
});

module.exports = router;
