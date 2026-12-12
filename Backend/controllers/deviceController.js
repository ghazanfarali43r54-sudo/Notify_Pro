
const asyncHandler = require("../utils/asyncHandler");
const deviceService = require("../services/deviceService");

// Get public Web Push configuration
const getPushConfig = asyncHandler(async (req, res) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;

  if (!publicKey) {
    return res.status(500).json({
      success: false,
      message: "Push notification configuration is unavailable",
    });
  }

  res.status(200).json({
    success: true,
    vapidPublicKey: publicKey,
  });
});

// Register device
const registerDevice = asyncHandler(async (req, res) => {
  const device = await deviceService.registerDevice(
    req.notifyApp,
    req.validatedBody
  );

  res.status(200).json({
    success: true,
    message: "Device registered successfully",
    device: {
      id: device._id,
      subscriber: device.subscriber,
      deviceId: device.deviceId,
      platform: device.platform,
      browser: device.browser,
      status: device.status,
      lastSeenAt: device.lastSeenAt,
    },
  });
});

// Get application devices
const getAppDevices = asyncHandler(async (req, res) => {
  const devices = await deviceService.getAppDevices(
    req.user._id,
    req.params.appId
  );

  res.status(200).json({
    success: true,
    count: devices.length,
    devices,
  });
});

module.exports = {
  getPushConfig,
  registerDevice,
  getAppDevices,
};
