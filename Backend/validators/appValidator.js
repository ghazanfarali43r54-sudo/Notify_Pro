
const mongoose = require("mongoose");
const AppError = require("../utils/AppError");

// Allowed application platforms
const ALLOWED_PLATFORMS = ["web", "android", "ios"];

// Validate website URL
const validateWebsiteUrl = (websiteUrl) => {
  if (typeof websiteUrl !== "string" || !websiteUrl.trim()) {
    throw new AppError("A valid website URL is required", 400);
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(websiteUrl.trim());
  } catch {
    throw new AppError("Please provide a valid website URL", 400);
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new AppError("Website URL must use HTTP or HTTPS", 400);
  }

  return parsedUrl.toString();
};

// Validate platforms
const validatePlatforms = (platforms) => {
  if (!Array.isArray(platforms) || platforms.length === 0) {
    throw new AppError("At least one platform is required", 400);
  }

  const isValid = platforms.every(
    (platform) =>
      typeof platform === "string" &&
      ALLOWED_PLATFORMS.includes(platform)
  );

  if (!isValid) {
    throw new AppError(
      "Platforms must be web, android, or ios",
      400
    );
  }

  return [...new Set(platforms)];
};

// Validate application creation data
const validateCreateApp = (req, res, next) => {
  try {
    const { name, websiteUrl, platforms } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      throw new AppError("Application name is required", 400);
    }

    req.validatedBody = {
      name: name.trim(),
      websiteUrl: validateWebsiteUrl(websiteUrl),
      platforms:
        platforms === undefined
          ? ["web"]
          : validatePlatforms(platforms),
    };

    next();
  } catch (error) {
    next(error);
  }
};

// Validate application ID
const validateAppId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return next(new AppError("Invalid application ID", 400));
  }

  next();
};

// Validate application update data
const validateUpdateApp = (req, res, next) => {
  try {
    const { name, websiteUrl, platforms } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        throw new AppError("Application name cannot be empty", 400);
      }

      updates.name = name.trim();
    }

    if (websiteUrl !== undefined) {
      updates.websiteUrl = validateWebsiteUrl(websiteUrl);
    }

    if (platforms !== undefined) {
      updates.platforms = validatePlatforms(platforms);
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError(
        "Please provide at least one valid field to update",
        400
      );
    }

    req.validatedBody = updates;

    next();
  } catch (error) {
    next(error);
  }
};

// Validate application status update
const validateAppStatus = (req, res, next) => {
  try {
    const { status } = req.body;

    if (!["active", "suspended"].includes(status)) {
      throw new AppError(
        "Status must be either active or suspended",
        400
      );
    }

    req.validatedBody = { status };

    next();
  } catch (error) {
    next(error);
  }
};
const validateAppLimits = (req, res, next) => {
  try {
    const {
      monthlyQuota,
      requestsPerMinute,
    } = req.body;

    const updates = {};

    if (monthlyQuota !== undefined) {
      if (
        !Number.isInteger(monthlyQuota) ||
        monthlyQuota < 1 ||
        monthlyQuota > 10000000
      ) {
        throw new AppError(
          "Monthly quota must be an integer between 1 and 10000000",
          400
        );
      }

      updates.monthlyQuota = monthlyQuota;
    }

    if (requestsPerMinute !== undefined) {
      if (
        !Number.isInteger(requestsPerMinute) ||
        requestsPerMinute < 1 ||
        requestsPerMinute > 100000
      ) {
        throw new AppError(
          "Requests per minute must be an integer between 1 and 100000",
          400
        );
      }

      updates.requestsPerMinute = requestsPerMinute;
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError(
        "Please provide at least one valid API limit",
        400
      );
    }

    req.validatedBody = updates;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  validateCreateApp,
  validateAppId,
  validateUpdateApp,
  validateAppStatus,
  validateAppLimits,
};
