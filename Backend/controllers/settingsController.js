const asyncHandler = require("../utils/asyncHandler");
const settingsService = require("../services/settingsService");

const getSettings = asyncHandler(async (req, res) => {
  const user = await settingsService.getSettings(req.user._id);

  res.status(200).json({
    success: true,
    user,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await settingsService.updateProfile(
    req.user._id,
    req.validatedBody
  );

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    user,
  });
});

const updatePreferences = asyncHandler(async (req, res) => {
  const user = await settingsService.updatePreferences(
    req.user._id,
    req.validatedBody
  );

  res.status(200).json({
    success: true,
    message: "Preferences updated successfully",
    user,
  });
});

const updatePassword = asyncHandler(async (req, res) => {
  await settingsService.updatePassword(
    req.user._id,
    req.validatedBody
  );

  res.status(200).json({
    success: true,
    message: "Password updated successfully",
  });
});

module.exports = {
  getSettings,
  updateProfile,
  updatePreferences,
  updatePassword,
};