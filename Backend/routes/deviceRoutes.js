
const express = require("express");
const router = express.Router();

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
  deviceRegisterLimiter,
} = require("../middleware/publicApiRateLimit");

const {
  validateRegisterDevice,
  validateDeviceAppId,
} = require("../validators/deviceValidator");

// Get public Web Push configuration
router.get(
  "/config",
  publicAppAuth,
  getPushConfig
);

// Public website device registration
router.post(
  "/register",
  deviceRegisterLimiter,
  publicAppAuth,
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
