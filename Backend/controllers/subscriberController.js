const asyncHandler = require("../utils/asyncHandler");
const subscriberService = require("../services/subscriberService");

// Register subscriber
const registerSubscriber = asyncHandler(async (req, res) => {
  const result = await subscriberService.registerSubscriber(
    req.notifyApp._id,
    req.validatedBody
  );

  res.status(result.statusCode).json({
    success: true,
    message: "Subscriber registered successfully",
    subscriber: result.subscriber,
  });
});

// Get application subscribers
const getAppSubscribers = asyncHandler(async (req, res) => {
  const subscribers = await subscriberService.getAppSubscribers(
    req.user._id,
    req.params.appId
  );

  res.status(200).json({
    success: true,
    count: subscribers.length,
    subscribers,
  });
});

// Update subscriber
const updateSubscriber = asyncHandler(async (req, res) => {
  const subscriber = await subscriberService.updateSubscriber(
    req.user._id,
    req.params.appId,
    req.params.subscriberId,
    req.validatedBody
  );

  res.status(200).json({
    success: true,
    message: "Subscriber updated successfully",
    subscriber,
  });
});

// Unsubscribe subscriber
const unsubscribeSubscriber = asyncHandler(async (req, res) => {
  const subscriber = await subscriberService.unsubscribeSubscriber(
    req.notifyApp._id,
    req.body.subscriberId
  );

  res.status(200).json({
    success: true,
    message: "Subscriber unsubscribed successfully",
    subscriber,
  });
});

module.exports = {
  registerSubscriber,
  getAppSubscribers,
  updateSubscriber,
  unsubscribeSubscriber,
};
