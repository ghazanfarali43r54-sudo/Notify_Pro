const express = require("express");
const router = express.Router();

const {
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

// Public website device registration
router.post(
  "/register",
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
