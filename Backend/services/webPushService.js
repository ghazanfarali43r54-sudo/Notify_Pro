
const webpush = require("web-push");
const AppError = require("../utils/AppError");


const sendWebPushNotification = async (
  pushSubscription,
  notificationPayload,
  vapidDetails
) => {
  if (
    !vapidDetails?.subject ||
    !vapidDetails?.publicKey ||
    !vapidDetails?.privateKey
  ) {
    throw new AppError("Application VAPID configuration is missing", 500);
  }

  if (
    !pushSubscription?.endpoint ||
    !pushSubscription.keys?.p256dh ||
    !pushSubscription.keys?.auth
  ) {
    return {
      success: false,
      expired: false,
      retryable: false,
      statusCode: 400,
      message: "Invalid push subscription",
    };
  }

  if (!notificationPayload || typeof notificationPayload !== "object") {
    throw new AppError("Invalid notification payload", 400);
  }


  try {
    const response = await webpush.sendNotification(
      pushSubscription,
      JSON.stringify(notificationPayload),
      {
        TTL: 60,
        urgency: "normal",
        vapidDetails,
      }
    );

    return {
      success: true,
      expired: false,
      retryable: false,
      statusCode: response.statusCode,
      message: "Push provider accepted notification",
    };
  } catch (error) {
    const statusCode = error.statusCode || null;
    const networkErrorCodes = [
      "ECONNRESET",
      "ECONNREFUSED",
      "ETIMEDOUT",
      "EHOSTUNREACH",
      "ENETUNREACH",
      "EAI_AGAIN",
      "ECONNABORTED",
    ];

    const expired = statusCode === 404 || statusCode === 410;

    const retryable =
      !statusCode ||
      statusCode === 408 ||
      statusCode === 429 ||
      statusCode >= 500 ||
      networkErrorCodes.includes(error.code);

    console.error("WEB PUSH ERROR:", {
      statusCode,
      code: error.code || null,
      message: error.message || "Unknown push error",

    });

    return {
      success: false,
      expired,
      retryable: !expired && retryable,
      statusCode: statusCode || 500,
      message: error.message || "Push notification failed",
    };
  }
};

module.exports = {
  sendWebPushNotification,
};
