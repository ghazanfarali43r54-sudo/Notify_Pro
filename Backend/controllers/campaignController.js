const asyncHandler = require("../utils/asyncHandler");
const campaignService = require("../services/campaignService");
const campaignDeliveryService = require("../services/campaignDeliveryService");
const campaignAnalyticsService = require("../services/campaignAnalyticsService");

// Create campaign
const createCampaign = asyncHandler(async (req, res) => {
  const campaign = await campaignService.createCampaign(
    req.user._id,
    req.params.appId,
    req.validatedBody
  );

  res.status(201).json({
    success: true,
    message: "Campaign created successfully",
    campaign,
  });
});

// Get all campaigns
const getCampaigns = asyncHandler(async (req, res) => {
  const campaigns = await campaignService.getCampaigns(
    req.user._id,
    req.params.appId
  );

  res.status(200).json({
    success: true,
    count: campaigns.length,
    campaigns,
  });
});

// Get single campaign
const getCampaignById = asyncHandler(async (req, res) => {
  const campaign = await campaignService.getCampaignById(
    req.user._id,
    req.params.appId,
    req.params.campaignId
  );

  res.status(200).json({
    success: true,
    campaign,
  });
});

// Update campaign
const updateCampaign = asyncHandler(async (req, res) => {
  const campaign = await campaignService.updateCampaign(
    req.user._id,
    req.params.appId,
    req.params.campaignId,
    req.validatedBody
  );

  res.status(200).json({
    success: true,
    message: "Campaign updated successfully",
    campaign,
  });
});

// Delete campaign
const deleteCampaign = asyncHandler(async (req, res) => {
  await campaignService.deleteCampaign(
    req.user._id,
    req.params.appId,
    req.params.campaignId
  );

  res.status(200).json({
    success: true,
    message: "Campaign deleted successfully",
  });
});


 
// Schedule campaign
const scheduleCampaign = asyncHandler(async (req, res) => {
  const campaign = await campaignService.scheduleCampaign(
    req.user._id,
    req.params.appId,
    req.params.campaignId,
    req.validatedBody
  );

  res.status(200).json({
    success: true,
    message: "Campaign scheduled successfully",
    campaign,
  });
});

// Cancel scheduled campaign
const cancelScheduledCampaign = asyncHandler(async (req, res) => {
  const campaign = await campaignService.cancelScheduledCampaign(
    req.user._id,
    req.params.appId,
    req.params.campaignId
  );

  res.status(200).json({
    success: true,
    message: "Scheduled campaign cancelled successfully",
    campaign,
  });
});

// Send campaign immediately

const sendCampaign = asyncHandler(async (req, res) => {
  const result = await campaignDeliveryService.sendCampaign(
    req.user._id,
    req.params.appId,
    req.params.campaignId
  );

  res.status(202).json({
    success: true,
    message: "Campaign added to delivery queue",
    campaign: result.campaign,
    results: result.results,
  });
});

// Get campaign delivery analytics
const getCampaignAnalytics = asyncHandler(async (req, res) => {
  const analytics = await campaignAnalyticsService.getCampaignAnalytics(
    req.user._id,
    req.params.appId,
    req.params.campaignId
  );

  res.status(200).json({
    success: true,
    data: analytics,
  });
});

// Get paginated device-level delivery records
const getCampaignDeliveries = asyncHandler(async (req, res) => {
  const result = await campaignAnalyticsService.getCampaignDeliveries(
    req.user._id,
    req.params.appId,
    req.params.campaignId,
    req.query
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

module.exports = {
  createCampaign,
  getCampaigns,
  getCampaignById,
  updateCampaign,
  deleteCampaign,
  scheduleCampaign,
  cancelScheduledCampaign,
  sendCampaign,
  getCampaignAnalytics,
  getCampaignDeliveries,
};