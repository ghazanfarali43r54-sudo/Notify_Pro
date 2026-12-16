const mongoose = require("mongoose");

const App = require("../models/App");
const Campaign = require("../models/Campaign");
const Device = require("../models/Device");
const { decrypt } = require("../utils/encryption");
const AppError = require("../utils/AppError");
const { sendWebPushNotification } = require("./webPushService");

// Check whether a subscriber matches the campaign audience
const matchesAudience = (subscriber, audience) => {
  if (!subscriber) {
    return false;
  }

  if (audience.type === "all") {
    return true;
  }

  if (audience.type === "selected") {
    return (audience.subscriberIds || []).some(
      (id) => id.toString() === subscriber._id.toString()
    );
  }

  if (audience.type === "tags") {
    const requiredTags = audience.tags;

    if (!requiredTags) {
      return false;
    }

    const entries =
      requiredTags instanceof Map
        ? [...requiredTags.entries()]
        : Object.entries(requiredTags);

    const subscriberTags = subscriber.tags;

    return entries.every(([key, value]) => {
      let actualValue;

      if (subscriberTags instanceof Map) {
        actualValue = subscriberTags.get(key);
      } else {
        actualValue = subscriberTags?.[key];
      }

      return actualValue === value;
    });
  }

  return false;
};

// Send a campaign immediately
const sendCampaign = async (userId, appId, campaignId) => {
  if (
    !mongoose.Types.ObjectId.isValid(appId) ||
    !mongoose.Types.ObjectId.isValid(campaignId)
  ) {
    throw new AppError("Invalid application or campaign ID", 400);
  }

  // Verify application ownership
  const app = await App.findOne({
    _id: appId,
    userId,
  }).select("+vapidPrivateKeyEncrypted");

  if (!app) {
    throw new AppError("Application not found", 404);
  }
  if (app.status !== "active") {
    throw new AppError(
      "This application is suspended and cannot send campaigns",
      403
    );
  }
  if (
    !app.vapidPublicKey ||
    !app.vapidPrivateKeyEncrypted ||
    !process.env.VAPID_SUBJECT
  ) {
    throw new AppError("Application Web Push configuration is incomplete", 500);
  }

  const vapidDetails = {
    subject: process.env.VAPID_SUBJECT,
    publicKey: app.vapidPublicKey,
    privateKey: decrypt(app.vapidPrivateKeyEncrypted),
  };
  // Find campaign belonging to this application
  const existingCampaign = await Campaign.findOne({
    _id: campaignId,
    app: app._id,
  });

  if (!existingCampaign) {
    throw new AppError("Campaign not found", 404);
  }

  // This delivery service currently supports web push only
  if (!existingCampaign.channels.includes("web_push")) {
    throw new AppError(
      "This campaign does not include the web_push channel",
      400
    );
  }
  const previousCampaignStatus = existingCampaign.status;

  // Atomically claim the campaign to prevent duplicate sending
  const campaign = await Campaign.findOneAndUpdate(
    {
      _id: campaignId,
      app: app._id,
      status: { $in: ["draft", "scheduled"] },
    },
    {
      $set: {
        status: "processing",
        startedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  if (!campaign) {
    throw new AppError("Campaign cannot be sent in its current status", 400);
  }

  // Recheck application status after claiming the campaign
  const activeApp = await App.findOne({
    _id: app._id,
    userId,
    status: "active",
  }).select("_id");

  if (!activeApp) {
    await Campaign.updateOne(
      {
        _id: campaign._id,
        app: app._id,
        status: "processing",
      },
      {
        $set: {
          status: previousCampaignStatus,
        },
        $unset: {
          startedAt: 1,
        },
      }
    );

    throw new AppError(
      "Application was suspended. Campaign delivery was stopped.",
      403
    );
  }
  try {
    // Find active devices and load their subscriber details
    const devices = await Device.find({
      app: app._id,
      status: "active",
    }).populate({
      path: "subscriber",
      select: "name email externalId tags status consent",
    });

    // Keep only eligible subscribers matching the audience
    const eligibleDevices = devices.filter((device) => {
      const subscriber = device.subscriber;

      if (!subscriber) {
        return false;
      }

      if (subscriber.status !== "active") {
        return false;
      }

      if (subscriber.consent?.granted !== true) {
        return false;
      }

      if (!matchesAudience(subscriber, campaign.audience)) {
        return false;
      }

      return true;
    });

    let sent = 0;
    let failed = 0;

    // Send notifications one by one
    for (const device of eligibleDevices) {
      try {
        if (!device.pushSubscription?.endpoint) {
          failed++;
          continue;
        }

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
          sent++;
        } else {
          failed++;

          // Expired subscriptions must no longer receive notifications
          if (result.expired) {
            device.status = "inactive";
            await device.save();
          }
        }
      } catch (error) {
        failed++;
        console.error("Device notification failed:", device._id, error.message);
      }
    }

    // Update campaign statistics
    campaign.statistics.targeted = eligibleDevices.length;
    campaign.statistics.sent = sent;
    campaign.statistics.failed = failed;

    // Web Push acceptance does not confirm actual device delivery
    campaign.statistics.delivered = 0;

    campaign.status = "completed";
    campaign.completedAt = new Date();

    await campaign.save();

    return {
      campaign,
      results: {
        targeted: eligibleDevices.length,
        sent,
        failed,
        delivered: 0,
      },
    };
  } catch (error) {
    // Mark campaign failed if the delivery process itself crashes
    campaign.status = "failed";
    campaign.completedAt = new Date();
    await campaign.save();

    throw error;
  }
};

module.exports = {
  sendCampaign,
};
