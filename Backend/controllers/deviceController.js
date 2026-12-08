const asyncHandler = require("../utils/asyncHandler");
const deviceService = require("../services/deviceService");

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
  registerDevice,
  getAppDevices,
};
