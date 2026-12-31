const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getSettings,
  updateProfile,
  updatePreferences,
  updatePassword,
} = require("../controllers/settingsController");

const {
  validateProfileUpdate,
  validatePreferencesUpdate,
  validatePasswordUpdate,
} = require("../validators/settingsValidator");

router.use(protect);

router.get("/", getSettings);

router.patch(
  "/profile",
  validateProfileUpdate,
  updateProfile
);

router.patch(
  "/preferences",
  validatePreferencesUpdate,
  updatePreferences
);

router.patch(
  "/password",
  validatePasswordUpdate,
  updatePassword
);

module.exports = router;