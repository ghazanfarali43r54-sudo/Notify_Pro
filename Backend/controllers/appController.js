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
  const app = await appService.getAppById(
    req.user._id,
    req.params.id
  );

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

module.exports = {
  createApp,
  getMyApps,
  getAppById,
  updateApp,
};
