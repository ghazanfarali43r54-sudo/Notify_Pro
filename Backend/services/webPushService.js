
const webpush = require("web-push");
const AppError = require("../utils/AppError");

let vapidConfigured = false;

// Configure VAPID keys
const configureVapid = () => {
  if (vapidConfigured) {
    return;
  }

  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    throw new AppError(
      "VAPID configuration is missing",
      500
    );
  }

  try {
    webpush.setVapidDetails(
      subject,
      publicKey,
      privateKey
    );

    vapidConfigured = true;
  } catch (error) {
    throw new AppError(
      "VAPID configuration is invalid",
      500
    );
  }
};

// Send one Web Push notification
const sendWebPushNotification = async (
  pushSubscription,
  notificationPayload
) => {
  configureVapid();

  if (
    !pushSubscription ||
    !pushSubscription.endpoint ||
    !pushSubscription.keys?.p256dh ||
    !pushSubscription.keys?.auth
  ) {
    throw new AppError(
      "Invalid push subscription",
      400
    );
  }

  if (
    !notificationPayload ||
    typeof notificationPayload !== "object"
  ) {
    throw new AppError(
      "Invalid notification payload",
      400
    );
  }

  const payload = JSON.stringify(notificationPayload);

  try {
    const response = await webpush.sendNotification(
      pushSubscription,
      payload,
      {
        TTL: 60,
        urgency: "normal",
      }
    );

    return {
      success: true,
      expired: false,
      statusCode: response.statusCode,
    };
  } catch (error) {
    // Subscription is no longer valid
    if (error.statusCode === 404 || error.statusCode === 410) {
      return {
        success: false,
        expired: true,
        statusCode: error.statusCode,
        message: "Push subscription has expired",
      };
    }

    // Other delivery failures
    return {
      success: false,
      expired: false,
      statusCode: error.statusCode || 500,
      message: error.message || "Push notification failed",
    };
  }
};

module.exports = {
  sendWebPushNotification,
};
