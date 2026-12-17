
const mongoose = require("mongoose");

const App = require("../models/App");
const Campaign = require("../models/Campaign");
const CampaignDelivery = require("../models/CampaignDelivery");
const AppError = require("../utils/AppError");

const DELIVERY_STATUSES = [
  "pending",
  "processing",
  "retrying",
  "sent",
  "failed",
];

const getOwnedCampaign = async (userId, appId, campaignId) => {
  if (
    !mongoose.Types.ObjectId.isValid(appId) ||
    !mongoose.Types.ObjectId.isValid(campaignId)
  ) {
    throw new AppError("Invalid application or campaign ID", 400);
  }

  const app = await App.findOne({
    _id: appId,
    userId,
  }).select("_id");

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  const campaign = await Campaign.findOne({
    _id: campaignId,
    app: app._id,
  }).lean();

  if (!campaign) {
    throw new AppError("Campaign not found", 404);
  }

  return campaign;
};

const getCampaignAnalytics = async (userId, appId, campaignId) => {
  const campaign = await getOwnedCampaign(
    userId,
    appId,
    campaignId
  );

  const [
    total,
    pending,
    processing,
    retrying,
    sent,
    failed,
    retried,
  ] = await Promise.all([
    CampaignDelivery.countDocuments({ campaign: campaign._id }),
    CampaignDelivery.countDocuments({
      campaign: campaign._id,
      status: "pending",
    }),
    CampaignDelivery.countDocuments({
      campaign: campaign._id,
      status: "processing",
    }),
    CampaignDelivery.countDocuments({
      campaign: campaign._id,
      status: "retrying",
    }),
    CampaignDelivery.countDocuments({
      campaign: campaign._id,
      status: "sent",
    }),
    CampaignDelivery.countDocuments({
      campaign: campaign._id,
      status: "failed",
    }),
    CampaignDelivery.countDocuments({
      campaign: campaign._id,
      attempts: { $gt: 1 },
    }),
  ]);

  return {
    campaign: {
      id: campaign._id,
      name: campaign.name,
      status: campaign.status,
      startedAt: campaign.startedAt,
      completedAt: campaign.completedAt,
    },
    statistics: {
      targeted: total,
      sent,
      delivered: campaign.statistics?.delivered || 0,
      failed,
      pending,
      processing,
      retrying,
      retried,
      remaining: pending + processing + retrying,
    },
  };
};

const getCampaignDeliveries = async (
  userId,
  appId,
  campaignId,
  query = {}
) => {
  const campaign = await getOwnedCampaign(
    userId,
    appId,
    campaignId
  );

  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20)
  );

  const filter = {
    campaign: campaign._id,
  };

  if (query.status) {
    if (!DELIVERY_STATUSES.includes(query.status)) {
      throw new AppError("Invalid delivery status filter", 400);
    }

    filter.status = query.status;
  }

  const [deliveries, total] = await Promise.all([
    CampaignDelivery.find(filter)
      .select(
        "device subscriber status attempts maxAttempts nextAttemptAt lockedUntil lastAttemptAt sentAt lastError providerStatusCode createdAt updatedAt"
      )
      .populate({
        path: "device",
        select: "deviceId platform browser status lastSeenAt",
      })
      .populate({
        path: "subscriber",
        select: "name email externalId",
      })
      .sort({ updatedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    CampaignDelivery.countDocuments(filter),
  ]);

  return {
    deliveries,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

module.exports = {
  getCampaignAnalytics,
  getCampaignDeliveries,
};
