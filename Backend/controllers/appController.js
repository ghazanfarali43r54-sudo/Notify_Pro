const asyncHandler = require("../utils/asyncHandler");
const appService = require("../services/appService");

 
// Create application
const createApp = asyncHandler(async (req, res) => {
  const { app, apiKey } = await appService.createApp(
    req.user._id,
    req.validatedBody
  );

  res.status(201).json({
    success: true,
    message: "Application created successfully",
    app: {
      id: app._id,
      appId: app.appId,
      name: app.name,
      websiteUrl: app.websiteUrl,
      platforms: app.platforms,
      apiKey,
      status: app.status,
      createdAt: app.createdAt,
    },
  });
});

// Get all applications
const getMyApps = asyncHandler(async (req, res) => {
  const apps = await appService.getMyApps(req.user._id);

  res.status(200).json({
    success: true,
    count: apps.length,
    apps,
  });
});

// Get one application
const getAppById = asyncHandler(async (req, res) => {
  const app = await appService.getAppById(req.user._id, req.params.id);

  res.status(200).json({
    success: true,
    app,
  });
});

// Update application
const updateApp = asyncHandler(async (req, res) => {
  const app = await appService.updateApp(
    req.user._id,
    req.params.id,
    req.validatedBody
  );

  res.status(200).json({
    success: true,
    message: "Application updated successfully",
    app,
  });
});

// Regenerate API key
const regenerateApiKey = asyncHandler(async (req, res) => {
  const { app, apiKey } = await appService.regenerateApiKey(
    req.user._id,
    req.params.id
  );

  res.status(200).json({
    success: true,
    message: "API key regenerated successfully",
    apiKey,
    app: {
      id: app._id,
      name: app.name,
      apiKeyPrefix: app.apiKeyPrefix,
    },
  });
});

// Activate or suspend application
const updateAppStatus = asyncHandler(async (req, res) => {
  const app = await appService.updateAppStatus(
    req.user._id,
    req.params.id,
    req.validatedBody.status
  );

  res.status(200).json({
    success: true,
    message: `Application ${
      app.status === "active" ? "activated" : "suspended"
    } successfully`,
    app,
  });
});

// Permanently delete application
const deleteApp = asyncHandler(async (req, res) => {
  const deletedApp = await appService.deleteApp(req.user._id, req.params.id);

  res.status(200).json({
    success: true,
    message: "Application and all related data deleted successfully",
    deletedApp,
  });
});
const updateAppLimits = asyncHandler(async (req, res) => {
  const app = await appService.updateAppLimits(
    req.user._id,
    req.params.id,
    req.validatedBody
  );

  res.status(200).json({
    success: true,
    message: "Application API limits updated successfully",
    app: {
      id: app._id,
      name: app.name,
      monthlyQuota: app.monthlyQuota,
      requestsPerMinute: app.requestsPerMinute,
      quotaWarningThreshold: app.quotaWarningThreshold,
    },
  });
});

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
