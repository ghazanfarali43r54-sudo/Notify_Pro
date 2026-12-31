const AppError = require("../utils/AppError");

const validateProfileUpdate = (req, res, next) => {
  try {
    const { name, email, companyName } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        throw new AppError("Valid name is required", 400);
      }
      updates.name = name.trim();
    }

    if (email !== undefined) {
      if (typeof email !== "string") {
        throw new AppError("Valid email is required", 400);
      }

      const normalizedEmail = email.trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        throw new AppError("Please provide a valid email address", 400);
      }

      updates.email = normalizedEmail;
    }

    if (companyName !== undefined) {
      if (typeof companyName !== "string") {
        throw new AppError("Company name must be a string", 400);
      }
      updates.companyName = companyName.trim();
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError("No valid profile fields provided", 400);
    }

    req.validatedBody = updates;
    next();
  } catch (error) {
    next(error);
  }
};

const validatePreferencesUpdate = (req, res, next) => {
  try {
    const { notifications, timezone, dateFormat } = req.body;
    const updates = {};

    if (notifications !== undefined) {
      if (
        !notifications ||
        typeof notifications !== "object" ||
        Array.isArray(notifications)
      ) {
        throw new AppError("Invalid notification preferences", 400);
      }

      const allowedKeys = [
        "emailNotifications",
        "campaignUpdates",
        "productUpdates",
      ];

      updates.notifications = {};

      for (const [key, value] of Object.entries(notifications)) {
        if (!allowedKeys.includes(key) || typeof value !== "boolean") {
          throw new AppError("Invalid notification preference", 400);
        }
        updates.notifications[key] = value;
      }

      if (Object.keys(updates.notifications).length === 0) {
        throw new AppError("No notification preferences provided", 400);
      }
    }

    if (timezone !== undefined) {
      if (typeof timezone !== "string" || !timezone.trim()) {
        throw new AppError("Valid timezone is required", 400);
      }
      updates.timezone = timezone.trim();
    }

    if (dateFormat !== undefined) {
      const allowedFormats = [
        "DD/MM/YYYY",
        "MM/DD/YYYY",
        "YYYY-MM-DD",
      ];

      if (!allowedFormats.includes(dateFormat)) {
        throw new AppError("Invalid date format", 400);
      }
      updates.dateFormat = dateFormat;
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError("No valid preferences provided", 400);
    }

    req.validatedBody = updates;
    next();
  } catch (error) {
    next(error);
  }
};

const validatePasswordUpdate = (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (
      typeof currentPassword !== "string" ||
      !currentPassword
    ) {
      throw new AppError("Current password is required", 400);
    }

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 8
    ) {
      throw new AppError(
        "New password must be at least 8 characters",
        400
      );
    }

    if (currentPassword === newPassword) {
      throw new AppError(
        "New password must be different from current password",
        400
      );
    }

    req.validatedBody = { currentPassword, newPassword };
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  validateProfileUpdate,
  validatePreferencesUpdate,
  validatePasswordUpdate,
};