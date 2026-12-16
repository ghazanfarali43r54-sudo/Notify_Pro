
const webpush = require("web-push");
const AppError = require("../utils/AppError");

// Send one Web Push notification using the owning application's VAPID keys
const sendWebPushNotification = async (
  pushSubscription,
  notificationPayload,
  vapidDetails
) => {
  if (
    !vapidDetails ||
    !vapidDetails.subject ||
    !vapidDetails.publicKey ||
    !vapidDetails.privateKey
  ) {
    throw new AppError(
      "Application VAPID configuration is missing",
      500
    );
  }

  if (
    !pushSubscription ||
    !pushSubscription.endpoint ||
    !pushSubscription.keys?.p256dh ||
    !pushSubscription.keys?.auth
  ) {
    throw new AppError("Invalid push subscription", 400);
  }

  if (
    !notificationPayload ||
    typeof notificationPayload !== "object"
  ) {
    throw new AppError("Invalid notification payload", 400);
  }

  const payload = JSON.stringify(notificationPayload);

  try {
    const response = await webpush.sendNotification(
      pushSubscription,
      payload,
      {
        TTL: 60,
        urgency: "normal",
        vapidDetails,
      }
    );

    return {
      success: true,
      expired: false,
      statusCode: response.statusCode,
    };
  } catch (error) {
     console.error("WEB PUSH ERROR:", {
      statusCode: error.statusCode || null,
      message: error.message || "Unknown push error",
      body: error.body || null,
    });
    if (error.statusCode === 404 || error.statusCode === 410) {
      return {
        success: false,
        expired: true,
        statusCode: error.statusCode,
        message: "Push subscription has expired",
      };
    }

    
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
