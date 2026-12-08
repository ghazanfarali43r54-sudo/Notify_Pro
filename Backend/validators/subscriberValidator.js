const mongoose = require("mongoose");
const AppError = require("../utils/AppError");

// Validate MongoDB ObjectId
const validateObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// Validate public subscriber registration
const validateRegisterSubscriber = (req, res, next) => {
  try {
    const { externalId, name, email, consent } = req.body;

    if (!consent || consent.granted !== true) {
      throw new AppError("Notification consent is required", 400);
    }

    if (externalId !== undefined && typeof externalId !== "string") {
      throw new AppError("External ID must be a string", 400);
    }

    if (name !== undefined && typeof name !== "string") {
      throw new AppError("Name must be a string", 400);
    }

    if (
      email !== undefined &&
      email !== null &&
      typeof email !== "string"
    ) {
      throw new AppError("Email must be a string", 400);
    }

    const normalizedEmail = email
      ? email.trim().toLowerCase()
      : null;

    if (
      normalizedEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      throw new AppError("Please provide a valid email address", 400);
    }

    req.validatedBody = {
      externalId: externalId?.trim() || "",
      name: name?.trim() || "",
      email: normalizedEmail,
    };

    next();
  } catch (error) {
    next(error);
  }
};

// Validate application ID
const validateAppId = (req, res, next) => {
  if (!validateObjectId(req.params.appId)) {
    return next(new AppError("Invalid application ID", 400));
  }

  next();
};

// Validate application and subscriber IDs
const validateSubscriberParams = (req, res, next) => {
  const { appId, subscriberId } = req.params;

  if (
    !validateObjectId(appId) ||
    !validateObjectId(subscriberId)
  ) {
    return next(
      new AppError("Invalid application or subscriber ID", 400)
    );
  }

  next();
};

// Validate subscriber update data
const validateUpdateSubscriber = (req, res, next) => {
  try {
    const { name, email, tags } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string") {
        throw new AppError("Name must be a string", 400);
      }

      updates.name = name.trim();
    }

    if (email !== undefined) {
      if (
        email !== null &&
        typeof email !== "string"
      ) {
        throw new AppError("Please provide a valid email address", 400);
      }

      const normalizedEmail = email
        ? email.trim().toLowerCase()
        : null;

      if (
        normalizedEmail &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
      ) {
        throw new AppError("Please provide a valid email address", 400);
      }

      updates.email = normalizedEmail;
    }

    if (tags !== undefined) {
      if (
        !tags ||
        typeof tags !== "object" ||
        Array.isArray(tags) ||
        Object.values(tags).some(
          (value) => typeof value !== "string"
        )
      ) {
        throw new AppError(
          "Tags must be an object containing string values",
          400
        );
      }

      updates.tags = tags;
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError(
        "No valid fields provided for update",
        400
      );
    }

    req.validatedBody = updates;

    next();
  } catch (error) {
    next(error);
  }
};

// Validate public unsubscribe request
const validateUnsubscribeSubscriber = (req, res, next) => {
  const { subscriberId } = req.body;

  if (
    typeof subscriberId !== "string" ||
    !validateObjectId(subscriberId)
  ) {
    return next(
      new AppError("Valid subscriber ID is required", 400)
    );
  }

  next();
};

module.exports = {
  validateRegisterSubscriber,
  validateAppId,
  validateSubscriberParams,
  validateUpdateSubscriber,
  validateUnsubscribeSubscriber,
};
