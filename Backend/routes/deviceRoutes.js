const express = require("express");
const router = express.Router();

const trackApiUsage = require("../middleware/apiUsageMiddleware");
const monthlyQuotaMiddleware = require("../middleware/monthlyQuotaMiddleware");

const {
  appRateLimiter,
} = require("../middleware/publicApiRateLimit");

const {
  getPushConfig,
  registerDevice,
  getAppDevices,
} = require("../controllers/deviceController");

const { protect } = require("../middleware/authMiddleware");

const {
  publicAppAuth,
} = require("../middleware/publicAppMiddleware");

const {
  validateRegisterDevice,
  validateDeviceAppId,
} = require("../validators/deviceValidator");

// Public Web Push configuration
router.get(
  "/config",
  publicAppAuth,
  trackApiUsage("public_sdk"),
  appRateLimiter,
  monthlyQuotaMiddleware,
  getPushConfig
);

// Public device registration
router.post(
  "/register",
  publicAppAuth,
  trackApiUsage("public_sdk"),
  appRateLimiter,
  monthlyQuotaMiddleware,
  validateRegisterDevice,
  registerDevice
);

// Authenticated customer device listing
router.get(
  "/:appId",
  protect,
  validateDeviceAppId,
  getAppDevices
);

module.exports = router;