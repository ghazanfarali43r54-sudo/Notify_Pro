const crypto = require("crypto");
const App = require("../models/App");
const AppError = require("../utils/AppError");

// Generate a secure API key
const generateApiKey = () => {
  return `np_live_${crypto.randomBytes(32).toString("hex")}`;
};

// Hash API key before storing it
const hashApiKey = (apiKey) => {
  return crypto.createHash("sha256").update(apiKey).digest("hex");
};

// Create application
const createApp = async (userId, data) => {
  const apiKey = generateApiKey();
  const apiKeyHash = hashApiKey(apiKey);

  const app = await App.create({
    userId,
    name: data.name,
    websiteUrl: data.websiteUrl,
    platforms: data.platforms,
    apiKeyHash,
    apiKeyPrefix: apiKey.substring(0, 15),
  });

  return { app, apiKey };
};

// Get all applications belonging to a user
const getMyApps = async (userId) => {
  return await App.find({ userId })
    .select("-apiKeyHash -vapidPrivateKey")
    .sort({ createdAt: -1 });
};

// Get one application belonging to a user
const getAppById = async (userId, appId) => {
  const app = await App.findOne({
    _id: appId,
    userId,
  }).select("-apiKeyHash -vapidPrivateKey");

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  return app;
};

// Update application belonging to a user
const updateApp = async (userId, appId, updates) => {
  const app = await App.findOneAndUpdate(
    {
      _id: appId,
      userId,
    },
    {
      $set: updates,
    },
    {
      new: true,
      runValidators: true,
    }
  ).select("-apiKeyHash -vapidPrivateKey");

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  return app;
};

module.exports = {
  createApp,
  getMyApps,
  getAppById,
  updateApp,
};
