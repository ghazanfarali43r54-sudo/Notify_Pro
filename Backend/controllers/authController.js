
const asyncHandler = require("../utils/asyncHandler");
const authService = require("../services/authService");

// Register user
const registerUser = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.validatedBody);

  res.status(201).json({
    success: true,
    message: "Registration successful",
    token: result.token,
    user: result.user,
  });
});

// Login user
const loginUser = asyncHandler(async (req, res) => {
  
  const result = await authService.loginUser(req.validatedBody);

  res.status(200).json({
    success: true,
    message: "Login successful",
    token: result.token,
    user: result.user,
  });
});

// Google login
const googleLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginWithGoogle(
    req.validatedBody
  );

  res.status(200).json({
    success: true,
    message: "Google login successful",
    token: result.token,
    user: result.user,
  });
});

module.exports = {
  registerUser,
  loginUser,
  googleLogin,
};


