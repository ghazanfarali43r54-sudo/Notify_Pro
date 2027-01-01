
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const AppError = require("../utils/AppError");

const googleClient = new OAuth2Client();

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

// Login with email and password
const loginUser = async (data) => {
  
  const user = await User.findOne({
    email: data.email,
  }).select("+password");

  if (!user || !user.password) {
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

// Login or register with Google
const loginWithGoogle = async (data) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    throw new AppError(
      "Google authentication is not configured",
      503
    );
  }

  let payload;

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: data.credential,
      audience: clientId,
    });

    payload = ticket.getPayload();
  } catch {
    throw new AppError(
      "Invalid or expired Google credential",
      401
    );
  }

  if (
    !payload ||
    !payload.sub ||
    !payload.email ||
    payload.email_verified !== true
  ) {
    throw new AppError(
      "Google account email could not be verified",
      401
    );
  }

  const googleId = payload.sub;
  const email = payload.email.trim().toLowerCase();

  // First check whether this Google account already exists
  let user = await User.findOne({ googleId });

  if (!user) {
    // Check whether an account with this email already exists
    user = await User.findOne({ email }).select("+password");

    if (user) {
      // Link Google identity to the existing account
      if (user.googleId && user.googleId !== googleId) {
        throw new AppError(
          "This email is already linked to another Google account",
          409
        );
      }

      user.googleId = googleId;
      user.authProvider = user.password ? "both" : "google";
      user.emailVerified = true;

      await user.save();
    } else {
      // Create a new Google account
      user = await User.create({
        name: payload.name || email.split("@")[0],
        email,
        googleId,
        authProvider: "google",
        emailVerified: true,
      });
    }
  }

  // Suspended accounts cannot log in
  if (user.status !== "active") {
    throw new AppError("Your account is suspended", 403);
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
  loginWithGoogle,
};
