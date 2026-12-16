const mongoose = require("mongoose");
const AppError = require("../utils/AppError");

// Validate device registration
const validateRegisterDevice = (req, res, next) => {
  try {
    const {
      subscriberId,
      deviceId,
      platform,
      browser,
      pushSubscription,
    } = req.body;

    if (
      typeof subscriberId !== "string" ||
      !mongoose.Types.ObjectId.isValid(subscriberId)
    ) {
      throw new AppError("Valid subscriber ID is required", 400);
    }

    if (
      typeof deviceId !== "string" ||
      !deviceId.trim()
    ) {
      throw new AppError("Device ID is required", 400);
    }

    if (platform !== "web") {
      throw new AppError(
        "Only web devices are currently supported",
        400
      );
    }

    if (
      browser !== undefined &&
      typeof browser !== "string"
    ) {
      throw new AppError("Browser must be a string", 400);
    }

    if (
      !pushSubscription ||
      typeof pushSubscription !== "object" ||
      typeof pushSubscription.endpoint !== "string" ||
      !pushSubscription.endpoint.trim() ||
      !pushSubscription.keys ||
      typeof pushSubscription.keys.p256dh !== "string" ||
      !pushSubscription.keys.p256dh.trim() ||
      typeof pushSubscription.keys.auth !== "string" ||
      !pushSubscription.keys.auth.trim()
    ) {
      throw new AppError(
        "Valid push subscription details are required",
        400
      );
    }

    let endpointUrl;

    try {
      endpointUrl = new URL(pushSubscription.endpoint.trim());
    } catch {
      throw new AppError(
        "Invalid push subscription endpoint",
        400
      );
    }

    if (endpointUrl.protocol !== "https:") {
      throw new AppError(
        "Push subscription endpoint must use HTTPS",
        400
      );
    }

    const expirationTime =
      pushSubscription.expirationTime ?? null;

    if (
      expirationTime !== null &&
      (
        typeof expirationTime !== "number" ||
        !Number.isFinite(expirationTime)
      )
    ) {
      throw new AppError(
        "Invalid subscription expiration time",
        400
      );
    }

    req.validatedBody = {
      subscriberId,
      deviceId: deviceId.trim(),
      platform,
      browser: browser?.trim() || "",
      pushSubscription: {
        endpoint: endpointUrl.toString(),
        keys: {
          p256dh: pushSubscription.keys.p256dh,
          auth: pushSubscription.keys.auth,
        },
        expirationTime,
      },
    };

    next();
  } catch (error) {
    next(error);
  }
};

// Validate the application identifier used for device lookup
const validateDeviceAppId = (req, res, next) => {
  const appId = req.params.appId?.trim();

  if (!appId) {
    return next(
      new AppError("Application ID is required", 400)
    );
  }

  // Dashboard callers may pass Mongo's _id; SDK/Postman callers commonly
  // have the public appId. Keep both identifiers usable for device lookup.
  req.validatedAppId = appId;
  next();
};

module.exports = {
  validateRegisterDevice,
  validateDeviceAppId,
};
