const crypto = require("crypto");
const webpush = require("web-push");

const App = require("../models/App");
const Subscriber = require("../models/Subscriber");
const Device = require("../models/Device");
const Campaign = require("../models/Campaign");

const AppError = require("../utils/AppError");
const { encrypt } = require("../utils/encryption");
const MonthlyApiUsage = require("../models/MonthlyApiUsage");
const User = require("../models/User");
const { getPlan } = require("../config/subscriptionPlans");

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
  const user = await User.findById(userId).select(
    "status subscription"
  );

  if (!user || user.status !== "active") {
    throw new AppError("Your account is unavailable", 403);
  }

  const plan = getPlan(user.subscription?.plan || "free");

  const existingApps = await App.countDocuments({
    userId,
  });

  if (existingApps >= plan.maxApplications) {
    throw new AppError(
      `Your ${plan.name} plan allows a maximum of ${plan.maxApplications} applications. Upgrade your plan to create more.`,
      403
    );
  }

  const apiKey = generateApiKey();
  const apiKeyHash = hashApiKey(apiKey);

  const supportsWebPush =
    !data.platforms || data.platforms.includes("web");

  let vapidPublicKey = "";
  let vapidPrivateKeyEncrypted = "";

  if (supportsWebPush) {
    const vapidKeys = webpush.generateVAPIDKeys();

    vapidPublicKey = vapidKeys.publicKey;
    vapidPrivateKeyEncrypted = encrypt(vapidKeys.privateKey);
  }

  const app = await App.create({
    userId,
    name: data.name,
    websiteUrl: data.websiteUrl,
    platforms: data.platforms,
    apiKeyHash,
    apiKeyPrefix: apiKey.substring(0, 15),
    vapidPublicKey,
    vapidPrivateKeyEncrypted,
  });

  return { app, apiKey };
};

// Get all applications belonging to a user
const getMyApps = async (userId) => {
  return App.find({ userId })
    .select("-apiKeyHash -vapidPrivateKeyEncrypted")
    .sort({ createdAt: -1 });
};

// Get one application belonging to a user
const getAppById = async (userId, appId) => {
  const app = await App.findOne({
    _id: appId,
    userId,
  }).select("-apiKeyHash -vapidPrivateKeyEncrypted");

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  return app;
};

// Update application details
const updateApp = async (userId, appId, updates) => {
  const app = await App.findOneAndUpdate(
    { _id: appId, userId },
    { $set: updates },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("-apiKeyHash -vapidPrivateKeyEncrypted");

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  return app;
};

// Activate or suspend application
const updateAppStatus = async (userId, appId, status) => {
  if (!["active", "suspended"].includes(status)) {
    throw new AppError("Invalid application status", 400);
  }

  const app = await App.findOneAndUpdate(
    { _id: appId, userId },
    { $set: { status } },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("-apiKeyHash -vapidPrivateKeyEncrypted");

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  return app;
};
const updateAppLimits = async (userId, appId, updates) => {
  const app = await App.findOneAndUpdate(
    {
      _id: appId,
      userId,
    },
    {
      $set: updates,
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("-apiKeyHash -vapidPrivateKeyEncrypted");

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  return app;
};

// Permanently delete application and related records
const deleteApp = async (userId, appId) => {
  // First verify ownership and suspend the application.
  // This prevents new campaign deliveries from starting.
  const app = await App.findOneAndUpdate(
    {
      _id: appId,
      userId,
    },
    {
      $set: { status: "suspended" },
    },
    {
      returnDocument: "after",
    },
  );

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  // Never delete an application while a campaign is processing.
  const processingCampaign = await Campaign.findOne({
    app: app._id,
    status: "processing",
  }).select("_id");

  if (processingCampaign) {
    throw new AppError(
      "This application has a campaign currently processing. It has been suspended. Wait for the campaign to finish, then try deleting again.",
      409,
    );
  }

  // Remove dependent records before removing the application.
  await Device.deleteMany({ app: app._id });
  await Subscriber.deleteMany({ app: app._id });
  await Campaign.deleteMany({ app: app._id });
  await MonthlyApiUsage.deleteMany({ app: app._id });

  const deletedApp = await App.deleteOne({
    _id: app._id,
    userId,
  });

  if (deletedApp.deletedCount !== 1) {
    throw new AppError(
      "Application cleanup completed, but the application could not be deleted. Please refresh and check the application list.",
      500,
    );
  }

  return {
    id: app._id,
    name: app.name,
  };
};

// Regenerate application API key
const regenerateApiKey = async (userId, appId) => {
  const apiKey = generateApiKey();
  const apiKeyHash = hashApiKey(apiKey);

  const app = await App.findOneAndUpdate(
    { _id: appId, userId },
    {
      $set: {
        apiKeyHash,
        apiKeyPrefix: apiKey.substring(0, 15),
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("-apiKeyHash -vapidPrivateKeyEncrypted");

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  return { app, apiKey };
};

module.exports = {
  createApp,
  getMyApps,
  getAppById,
  updateApp,
  updateAppStatus,
  deleteApp,
  regenerateApiKey,
  updateAppLimits,
};
