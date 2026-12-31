const User = require("../models/User");
const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
};

// Return safe user data
const getSafeUser = (user) => {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    companyName: user.companyName,
  };
};

// Register user
const registerUser = async (data) => {
  const existingUser = await User.findOne({
    email: data.email,
  });

  if (existingUser) {
    throw new AppError("Email is already registered", 409);
  }

  const user = await User.create({
    name: data.name,
    email: data.email,
    password: data.password,
    companyName: data.companyName,
  });

  const token = generateToken(user._id);

  return {
    token,
    user: getSafeUser(user),
  };
};

// Login user
const loginUser = async (data) => {
 
  const payload = data;
  const user = await User.findOne({
    email: data.email,
  }).select("+password");

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  if (user.status !== "active") {
    throw new AppError("Your account is suspended", 403);
  }

  const isMatch = await user.comparePassword(data.password);
 
  if (!isMatch) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = generateToken(user._id);

  return {
    token,
    user: getSafeUser(user),
  };
};

module.exports = {
  registerUser,
  loginUser,
};
