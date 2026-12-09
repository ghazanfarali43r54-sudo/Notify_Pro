
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  validateAppId,
  validateCampaignParams,
  validateCreateCampaign,
  validateUpdateCampaign,
  validateScheduleCampaign,
} = require("../validators/campaignValidator");

const campaignController = require("../controllers/campaignController");

// All routes require authentication
router.use(protect);

// Create campaign
router.post(
  "/:appId",
  validateAppId,
  validateCreateCampaign,
  campaignController.createCampaign
);

// Get all campaigns
router.get(
  "/:appId",
  validateAppId,
  campaignController.getCampaigns
);

// Get single campaign
router.get(
  "/:appId/:campaignId",
  validateCampaignParams,
  campaignController.getCampaignById
);

// Update campaign
router.patch(
  "/:appId/:campaignId",
  validateCampaignParams,
  validateUpdateCampaign,
  campaignController.updateCampaign
);

// Delete campaign
router.delete(
  "/:appId/:campaignId",
  validateCampaignParams,
  campaignController.deleteCampaign
);

// Schedule campaign
router.patch(
  "/:appId/:campaignId/schedule",
  validateCampaignParams,
  validateScheduleCampaign,
  campaignController.scheduleCampaign
);

// Cancel scheduled campaign
router.patch(
  "/:appId/:campaignId/cancel-schedule",
  validateCampaignParams,
  campaignController.cancelScheduledCampaign
);
// Send campaign immediately
router.post(
  "/:appId/:campaignId/send",
  validateCampaignParams,
  campaignController.sendCampaign
);

module.exports = router;
