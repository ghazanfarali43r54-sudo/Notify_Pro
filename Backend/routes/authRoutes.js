const express = require("express");

const router = express.Router();

const {
  registerUser,
  loginUser,
} = require("../controllers/authController");

const {
  validateRegister,
  validateLogin,
} = require("../validators/authValidator");

const { protect } = require("../middleware/authMiddleware");

// Registration
router.post("/register", validateRegister, registerUser);

// Login
router.post("/login", validateLogin, loginUser);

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
