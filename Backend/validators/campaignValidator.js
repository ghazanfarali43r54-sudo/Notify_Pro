const mongoose = require("mongoose");
const AppError = require("../utils/AppError");

const allowedChannels = ["web_push", "email", "sms"];

const isValidUrl = (value) => {
  if (!value) return true;

  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
};

// Validate application ID
const validateAppId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.appId)) {
    return next(new AppError("Invalid application ID", 400));
  }

  next();
};

// Validate application and campaign IDs
const validateCampaignParams = (req, res, next) => {
  if (
    !mongoose.isValidObjectId(req.params.appId) ||
    !mongoose.isValidObjectId(req.params.campaignId)
  ) {
    return next(new AppError("Invalid application or campaign ID", 400));
  }

  next();
};

// Validate campaign audience
const validateAudience = (audience) => {
  if (!audience || typeof audience !== "object" || Array.isArray(audience)) {
    throw new AppError("Invalid campaign audience", 400);
  }

  const type = audience.type || "all";

  if (!["all", "tags", "selected"].includes(type)) {
    throw new AppError("Invalid audience type", 400);
  }

  if (type === "all") {
    return {
      type: "all",
      tags: {},
      subscriberIds: [],
    };
  }

  if (type === "tags") {
    const tags = audience.tags;

    if (
      !tags ||
      typeof tags !== "object" ||
      Array.isArray(tags) ||
      Object.keys(tags).length === 0
    ) {
      throw new AppError("At least one audience tag is required", 400);
    }

    for (const [key, value] of Object.entries(tags)) {
      if (
        !key.trim() ||
        typeof value !== "string" ||
        !value.trim()
      ) {
        throw new AppError("Invalid audience tag", 400);
      }
    }

    return {
      type: "tags",
      tags,
      subscriberIds: [],
    };
  }

  const subscriberIds = audience.subscriberIds;

  if (!Array.isArray(subscriberIds) || subscriberIds.length === 0) {
    throw new AppError("Select at least one subscriber", 400);
  }

  if (
    subscriberIds.some((id) => !mongoose.isValidObjectId(id)) ||
    new Set(subscriberIds.map(String)).size !== subscriberIds.length
  ) {
    throw new AppError("Invalid or duplicate subscriber ID", 400);
  }

  return {
    type: "selected",
    tags: {},
    subscriberIds,
  };
};

// Validate campaign creation
const validateCreateCampaign = (req, res, next) => {
  try {
    const { name, title, message, imageUrl, clickUrl, channels, audience } =
      req.body;

    if (typeof name !== "string" || !name.trim()) {
      throw new AppError("Campaign name is required", 400);
    }

    if (name.trim().length > 100) {
      throw new AppError("Campaign name cannot exceed 100 characters", 400);
    }

    if (typeof message !== "string" || !message.trim()) {
      throw new AppError("Campaign message is required", 400);
    }

    if (message.trim().length > 5000) {
      throw new AppError("Message cannot exceed 5000 characters", 400);
    }

    if (title !== undefined && typeof title !== "string") {
      throw new AppError("Invalid notification title", 400);
    }

    if (title && title.length > 200) {
      throw new AppError("Title cannot exceed 200 characters", 400);
    }

    if (
      imageUrl !== undefined &&
      (typeof imageUrl !== "string" || !isValidUrl(imageUrl))
    ) {
      throw new AppError("Invalid image URL", 400);
    }

    if (
      clickUrl !== undefined &&
      (typeof clickUrl !== "string" || !isValidUrl(clickUrl))
    ) {
      throw new AppError("Invalid click URL", 400);
    }

    if (
      !Array.isArray(channels) ||
      channels.length === 0 ||
      channels.some((channel) => !allowedChannels.includes(channel)) ||
      new Set(channels).size !== channels.length
    ) {
      throw new AppError("Invalid campaign channels", 400);
    }

    req.validatedBody = {
      name: name.trim(),
      title: title ? title.trim() : "",
      message: message.trim(),
      imageUrl: imageUrl || "",
      clickUrl: clickUrl || "",
      channels,
      audience: audience
        ? validateAudience(audience)
        : { type: "all", tags: {}, subscriberIds: [] },
    };

    next();
  } catch (error) {
    next(error);
  }
};

// Validate draft updates
const validateUpdateCampaign = (req, res, next) => {
  try {
    const body = req.body;
    const updates = {};

    if (Object.keys(body).length === 0) {
      throw new AppError("Provide at least one field to update", 400);
    }

    if (body.name !== undefined) {
      if (
        typeof body.name !== "string" ||
        !body.name.trim() ||
        body.name.trim().length > 100
      ) {
        throw new AppError("Invalid campaign name", 400);
      }

      updates.name = body.name.trim();
    }

    if (body.title !== undefined) {
      if (
        typeof body.title !== "string" ||
        body.title.length > 200
      ) {
        throw new AppError("Invalid notification title", 400);
      }

      updates.title = body.title.trim();
    }

    if (body.message !== undefined) {
      if (
        typeof body.message !== "string" ||
        !body.message.trim() ||
        body.message.trim().length > 5000
      ) {
        throw new AppError("Invalid campaign message", 400);
      }

      updates.message = body.message.trim();
    }

    for (const field of ["imageUrl", "clickUrl"]) {
      if (body[field] !== undefined) {
        if (
          typeof body[field] !== "string" ||
          !isValidUrl(body[field])
        ) {
          throw new AppError(`Invalid ${field}`, 400);
        }

        updates[field] = body[field];
      }
    }

    if (body.channels !== undefined) {
      if (
        !Array.isArray(body.channels) ||
        body.channels.length === 0 ||
        body.channels.some((channel) => !allowedChannels.includes(channel)) ||
        new Set(body.channels).size !== body.channels.length
      ) {
        throw new AppError("Invalid campaign channels", 400);
      }

      updates.channels = body.channels;
    }

    if (body.audience !== undefined) {
      updates.audience = validateAudience(body.audience);
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError("No valid fields provided for update", 400);
    }

    req.validatedBody = updates;
    next();
  } catch (error) {
    next(error);
  }
};

// Validate campaign scheduling
const validateScheduleCampaign = (req, res, next) => {
  try {
    const { scheduledAt, timezone } = req.body;

    if (!scheduledAt || typeof scheduledAt !== "string") {
      throw new AppError("Scheduled date is required", 400);
    }

    const date = new Date(scheduledAt);

    if (Number.isNaN(date.getTime()) || date <= new Date()) {
      throw new AppError("Scheduled date must be in the future", 400);
    }

    const selectedTimezone = timezone || "UTC";

    try {
      new Intl.DateTimeFormat("en-US", {
        timeZone: selectedTimezone,
      });
    } catch {
      throw new AppError("Invalid timezone", 400);
    }

    req.validatedBody = {
      scheduledAt: date,
      timezone: selectedTimezone,
    };

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  validateAppId,
  validateCampaignParams,
  validateCreateCampaign,
  validateUpdateCampaign,
  validateScheduleCampaign,
};
