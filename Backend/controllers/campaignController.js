const asyncHandler = require("../utils/asyncHandler");
const campaignService = require("../services/campaignService");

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

module.exports = {
  createCampaign,
  getCampaigns,
  getCampaignById,
  updateCampaign,
  deleteCampaign,
};
