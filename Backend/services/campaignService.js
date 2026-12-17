const Campaign = require("../models/Campaign");
const App = require("../models/App");
const Subscriber = require("../models/Subscriber");
const AppError = require("../utils/AppError");


// Verify that the app belongs to the logged-in customer
const getOwnedApp = async (userId, appId) => {
  const app = await App.findOne({
    _id: appId,
    userId,
  });

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  return app;
};

// Verify selected subscribers belong to this app
const validateSelectedSubscribers = async (appId, audience) => {
  if (audience?.type !== "selected") {
    return;
  }

  const subscriberIds = audience.subscriberIds || [];

  if (!subscriberIds.length) {
    throw new AppError(
      "Please select at least one subscriber",
      400
    );
  }

  const subscribers = await Subscriber.find({
    _id: { $in: subscriberIds },
    app: appId,
    status: "active",
    "consent.granted": true,
  }).select("_id");

  if (subscribers.length !== subscriberIds.length) {
    throw new AppError(
      "Some selected subscribers are invalid, inactive, or do not belong to this application",
      400
    );
  }
};

// Create campaign
const createCampaign = async (userId, appId, data) => {
  const app = await getOwnedApp(userId, appId);

  await validateSelectedSubscribers(app._id, data.audience);

  const campaign = await Campaign.create({
    ...data,
    app: app._id,
    createdBy: userId,
    status: "draft",
  });

  return campaign;
};

// Get all campaigns of an application
const getCampaigns = async (userId, appId) => {
  const app = await getOwnedApp(userId, appId);

  return Campaign.find({
    app: app._id,
  }).sort({ createdAt: -1 }).lean();
};

// Get single campaign
const getCampaignById = async (userId, appId, campaignId) => {
  const app = await getOwnedApp(userId, appId);

  const campaign = await Campaign.findOne({
    _id: campaignId,
    app: app._id,
  }).lean();

  if (!campaign) {
    throw new AppError("Campaign not found", 404);
  }

  return campaign;
};

// Update draft campaign
const updateCampaign = async (
  userId,
  appId,
  campaignId,
  updates
) => {
  const app = await getOwnedApp(userId, appId);

  const campaign = await Campaign.findOne({
    _id: campaignId,
    app: app._id,
  });

  if (!campaign) {
    throw new AppError("Campaign not found", 404);
  }

  if (campaign.status !== "draft") {
    throw new AppError(
      "Only draft campaigns can be updated",
      400
    );
  }

  if (updates.audience) {
    await validateSelectedSubscribers(app._id, updates.audience);
  }

  const allowedFields = [
    "name",
    "title",
    "message",
    "imageUrl",
    "clickUrl",
    "channels",
    "audience",
  ];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      campaign[field] = updates[field];
    }
  }

  await campaign.save();

  return campaign;
};

// Delete draft campaign
const deleteCampaign = async (
  userId,
  appId,
  campaignId
) => {
  const app = await getOwnedApp(userId, appId);

  const campaign = await Campaign.findOne({
    _id: campaignId,
    app: app._id,
  });

  if (!campaign) {
    throw new AppError("Campaign not found", 404);
  }

  if (campaign.status !== "draft") {
    throw new AppError(
      "Only draft campaigns can be deleted",
      400
    );
  }

  await campaign.deleteOne();

  return campaign;
};


// Schedule a draft campaign
const scheduleCampaign = async (
  userId,
  appId,
  campaignId,
  data
) => {
  const app = await getOwnedApp(userId, appId);

  const campaign = await Campaign.findOne({
    _id: campaignId,
    app: app._id,
  });

  if (!campaign) {
    throw new AppError("Campaign not found", 404);
  }

  if (campaign.status !== "draft") {
    throw new AppError(
      "Only draft campaigns can be scheduled",
      400
    );
  }

  // Recheck audience eligibility before scheduling
  await validateSelectedSubscribers(
    app._id,
    campaign.audience
  );

  // Atomic update prevents scheduling the same draft twice
  const updatedCampaign = await Campaign.findOneAndUpdate(
    {
      _id: campaignId,
      app: app._id,
      status: "draft",
    },
    {
      $set: {
        status: "scheduled",
        scheduledAt: data.scheduledAt,
        timezone: data.timezone,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!updatedCampaign) {
    throw new AppError(
      "Campaign is no longer available for scheduling",
      400
    );
  }

  return updatedCampaign;
};

// Cancel scheduled campaign and return it to draft
const cancelScheduledCampaign = async (
  userId,
  appId,
  campaignId
) => {
  const app = await getOwnedApp(userId, appId);

  const campaign = await Campaign.findOneAndUpdate(
    {
      _id: campaignId,
      app: app._id,
      status: "scheduled",
    },
    {
      $set: {
        status: "draft",
        scheduledAt: null,
        timezone: "UTC",
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!campaign) {
    throw new AppError(
      "Scheduled campaign not found or cannot be cancelled",
      404
    );
  }

  return campaign;
};


module.exports = {
  createCampaign,
  getCampaigns,
  getCampaignById,
  updateCampaign,
  deleteCampaign,
  scheduleCampaign,
  cancelScheduledCampaign,
};
