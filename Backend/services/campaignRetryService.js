
const CampaignDelivery = require("../models/CampaignDelivery");
const Campaign = require("../models/Campaign");
const App = require("../models/App");
const Device = require("../models/Device");
const { decrypt } = require("../utils/encryption");
const { sendWebPushNotification } = require("./webPushService");

const RETRY_DELAYS = [30 * 1000, 2 * 60 * 1000];
const LOCK_DURATION = 60 * 1000;

const updateCampaignStatistics = async (campaignId) => {
  const [total, sent, failed, retrying, retried] = await Promise.all([
    CampaignDelivery.countDocuments({ campaign: campaignId }),
    CampaignDelivery.countDocuments({
      campaign: campaignId,
      status: "sent",
    }),
    CampaignDelivery.countDocuments({
      campaign: campaignId,
      status: "failed",
    }),
    CampaignDelivery.countDocuments({
      campaign: campaignId,
      status: { $in: ["pending", "retrying", "processing"] },
    }),
    CampaignDelivery.countDocuments({
      campaign: campaignId,
      attempts: { $gt: 1 },
    }),
  ]);

  const update = {
    "statistics.targeted": total,
    "statistics.sent": sent,
    "statistics.failed": failed,
    "statistics.delivered": 0,
    "statistics.retrying": retrying,
    "statistics.retried": retried,
  };

  const campaignUpdate = {
    $set: update,
  };

  if (retrying === 0) {
    campaignUpdate.$set["status"] = "completed";
    campaignUpdate.$set["completedAt"] = new Date();
  } else {
    campaignUpdate.$set["status"] = "queued";
    campaignUpdate.$set["completedAt"] = null;
  }

  await Campaign.updateOne(
    { _id: campaignId },
    campaignUpdate
  );
};

const releaseDeliveryForSuspendedApp = async (delivery) => {
  await CampaignDelivery.updateOne(
    {
      _id: delivery._id,
      status: "processing",
    },
    {
      $set: {
        status: "pending",
        nextAttemptAt: new Date(Date.now() + 60 * 1000),
        lastError: "Application is suspended. Delivery paused.",
      },
      $inc: {
        attempts: -1,
      },
      $unset: {
        lockedUntil: 1,
      },
    }
  );
};

const processOneDelivery = async () => {
  const now = new Date();

  // Atomically claim one due record.
  // Expired processing locks are recovered after a server restart.
  const delivery = await CampaignDelivery.findOneAndUpdate(
    {
      $or: [
        {
          status: { $in: ["pending", "retrying"] },
          nextAttemptAt: { $lte: now },
        },
        {
          status: "processing",
          lockedUntil: { $lte: now },
        },
      ],
    },
    {
      $set: {
        status: "processing",
        lockedUntil: new Date(Date.now() + LOCK_DURATION),
        lastAttemptAt: now,
      },
      $inc: {
        attempts: 1,
      },
    },
    {
      sort: { nextAttemptAt: 1, createdAt: 1 },
      returnDocument: "after",
    }
  );

  if (!delivery) {
    return false;
  }

  try {
    const [campaign, app, device] = await Promise.all([
      Campaign.findById(delivery.campaign),
      App.findById(delivery.app).select("+vapidPrivateKeyEncrypted"),
      Device.findById(delivery.device),
    ]);

    if (!campaign) {
      await CampaignDelivery.updateOne(
        { _id: delivery._id },
        {
          $set: {
            status: "failed",
            lastError: "Campaign no longer exists",
          },
          $unset: { lockedUntil: 1 },
        }
      );
      return true;
    }

    // Pause rather than fail deliveries while an app is suspended.
    if (app && app.status !== "active") {
      await releaseDeliveryForSuspendedApp(delivery);
      return true;
    }

    if (!app || !device || device.status !== "active") {
      await CampaignDelivery.updateOne(
        { _id: delivery._id },
        {
          $set: {
            status: "failed",
            lastError: "Application or active device not found",
          },
          $unset: { lockedUntil: 1 },
        }
      );

      await updateCampaignStatistics(delivery.campaign);
      return true;
    }

    if (
      !device.pushSubscription?.endpoint ||
      !device.pushSubscription?.keys?.p256dh ||
      !device.pushSubscription?.keys?.auth
    ) {
      await CampaignDelivery.updateOne(
        { _id: delivery._id },
        {
          $set: {
            status: "failed",
            lastError: "Device has an invalid push subscription",
          },
          $unset: { lockedUntil: 1 },
        }
      );

      await updateCampaignStatistics(delivery.campaign);
      return true;
    }

    if (
      !app.vapidPublicKey ||
      !app.vapidPrivateKeyEncrypted ||
      !process.env.VAPID_SUBJECT
    ) {
      throw new Error("Application VAPID configuration is incomplete");
    }

    const vapidDetails = {
      subject: process.env.VAPID_SUBJECT,
      publicKey: app.vapidPublicKey,
      privateKey: decrypt(app.vapidPrivateKeyEncrypted),
    };

    const payload = {
      title: campaign.title,
      body: campaign.message,
      image: campaign.imageUrl || undefined,
      url: campaign.clickUrl || undefined,
      campaignId: campaign._id.toString(),
    };

    const result = await sendWebPushNotification(
      device.pushSubscription,
      payload,
      vapidDetails
    );

    if (result.success) {
      await CampaignDelivery.updateOne(
        { _id: delivery._id },
        {
          $set: {
            status: "sent",
            sentAt: new Date(),
            providerStatusCode: result.statusCode || null,
            lastError: "",
          },
          $unset: {
            lockedUntil: 1,
          },
        }
      );
    } else {
      if (result.expired) {
        device.status = "inactive";
        await device.save();
      }

      const shouldRetry =
        result.retryable &&
        delivery.attempts < delivery.maxAttempts;

      if (shouldRetry) {
        const delay =
          RETRY_DELAYS[delivery.attempts - 1] ||
          RETRY_DELAYS[RETRY_DELAYS.length - 1];

        await CampaignDelivery.updateOne(
          { _id: delivery._id },
          {
            $set: {
              status: "retrying",
              nextAttemptAt: new Date(Date.now() + delay),
              lastError: result.message,
              providerStatusCode: result.statusCode || null,
            },
            $unset: {
              lockedUntil: 1,
            },
          }
        );
      } else {
        await CampaignDelivery.updateOne(
          { _id: delivery._id },
          {
            $set: {
              status: "failed",
              lastError: result.message,
              providerStatusCode: result.statusCode || null,
            },
            $unset: {
              lockedUntil: 1,
            },
          }
        );
      }
    }
  } catch (error) {
    console.error(
      "Campaign delivery worker error:",
      delivery._id,
      error.message
    );

    const shouldRetry = delivery.attempts < delivery.maxAttempts;

    if (shouldRetry) {
      const delay =
        RETRY_DELAYS[delivery.attempts - 1] ||
        RETRY_DELAYS[RETRY_DELAYS.length - 1];

      await CampaignDelivery.updateOne(
        { _id: delivery._id },
        {
          $set: {
            status: "retrying",
            nextAttemptAt: new Date(Date.now() + delay),
            lastError: error.message || "Unexpected delivery error",
          },
          $unset: {
            lockedUntil: 1,
          },
        }
      );
    } else {
      await CampaignDelivery.updateOne(
        { _id: delivery._id },
        {
          $set: {
            status: "failed",
            lastError: error.message || "Unexpected delivery error",
          },
          $unset: {
            lockedUntil: 1,
          },
        }
      );
    }
  }

  await updateCampaignStatistics(delivery.campaign);

  return true;
};

const processRetryQueue = async () => {
  // Process a bounded batch per scheduler cycle.
  for (let index = 0; index < 100; index++) {
    const processed = await processOneDelivery();

    if (!processed) {
      break;
    }
  }
};

module.exports = {
  processRetryQueue,
};
