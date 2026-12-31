const User = require("../models/User");
const AppError = require("../utils/AppError");

const getSettings = async (userId) => {
  const user = await User.findById(userId).select(
    "name email companyName emailVerified preferences"
  );

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

const updateProfile = async (userId, updates) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (updates.email && updates.email !== user.email) {
    const existingUser = await User.findOne({
      email: updates.email,
      _id: { $ne: userId },
    });

    if (existingUser) {
      throw new AppError("Email is already registered", 409);
    }

    user.emailVerified = false;
  }

  Object.assign(user, updates);
  await user.save();

  return getSettings(userId);
};

const updatePreferences = async (userId, updates) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (updates.notifications) {
    for (const [key, value] of Object.entries(updates.notifications)) {
      user.set(`preferences.notifications.${key}`, value);
    }
  }

  if (updates.timezone !== undefined) {
    user.set("preferences.timezone", updates.timezone);
  }

  if (updates.dateFormat !== undefined) {
    user.set("preferences.dateFormat", updates.dateFormat);
  }

  await user.save();

  return getSettings(userId);
};

const updatePassword = async (userId, data) => {
  const user = await User.findById(userId).select("+password");

  if (!user) {
    throw new AppError("User not found", 404);
  }

  const isMatch = await user.comparePassword(data.currentPassword);

  if (!isMatch) {
    throw new AppError("Current password is incorrect", 401);
  }

  user.password = data.newPassword;
  await user.save();

  return true;
};

module.exports = {
  getSettings,
  updateProfile,
  updatePreferences,
  updatePassword,
};