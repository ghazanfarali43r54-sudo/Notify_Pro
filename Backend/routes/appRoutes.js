const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createApp,
  getMyApps,
  getAppById,
  updateApp,
  updateAppStatus,
  deleteApp,
  regenerateApiKey,
  updateAppLimits,
} = require("../controllers/appController");

const {
  validateCreateApp,
  validateAppId,
  validateUpdateApp,
  validateAppStatus,
  validateAppLimits,
} = require("../validators/appValidator");
const { getAppUsage } = require("../controllers/apiUsageController");

// All application routes require authentication
router.use(protect);

router.post("/", validateCreateApp, createApp);
router.get("/", getMyApps);

router.get("/:id", validateAppId, getAppById);
router.put("/:id", validateAppId, validateUpdateApp, updateApp);

router.patch("/:id/status", validateAppId, validateAppStatus, updateAppStatus);
router.patch("/:id/limits", validateAppId, validateAppLimits, updateAppLimits);
router.delete("/:id", validateAppId, deleteApp);

router.post("/:id/regenerate-api-key", validateAppId, regenerateApiKey);
router.get("/:id/usage", validateAppId, getAppUsage);

module.exports = router;
