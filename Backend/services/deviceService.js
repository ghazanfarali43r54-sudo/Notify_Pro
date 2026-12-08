
const Device = require("../models/Device");
const Subscriber = require("../models/Subscriber");
const App = require("../models/App");
const AppError = require("../utils/AppError");

// Register or update browser device
const registerDevice = async (app, data) => {
  // Confirm subscriber belongs to this application
  const subscriber = await Subscriber.findOne({
    _id: data.subscriberId,
    app: app._id,
  });

  if (!subscriber) {
    throw new AppError(
      "Subscriber not found for this application",
      404
    );
  }

  // Check active subscriber consent
  if (
    subscriber.status !== "active" ||
    subscriber.consent.granted !== true
  ) {
    throw new AppError(
      "Subscriber has not granted active notification consent",
      403
    );
  }

  // Check application platform
  if (!app.platforms.includes("web")) {
    throw new AppError(
      "Web platform is not enabled for this application",
      403
    );
  }

  // Create or update device
  const device = await Device.findOneAndUpdate(
    {
      app: app._id,
      deviceId: data.deviceId,
    },
    {
      $set: {
        subscriber: subscriber._id,
        platform: "web",
        browser: data.browser,
        pushSubscription: data.pushSubscription,
        status: "active",
        lastSeenAt: new Date(),
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return device;
};

// Get devices belonging to customer's application
const getAppDevices = async (userId, appId) => {
  // Verify application ownership
  const app = await App.findOne({
    _id: appId,
    userId,
  });

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  const devices = await Device.find({
    app: app._id,
  })
    .select("-pushSubscription")
    .populate("subscriber", "name email externalId")
    .sort({ createdAt: -1 });

  return devices;
};

module.exports = {
  registerDevice,
  getAppDevices,
};
