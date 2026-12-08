
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  validateAppId,
  validateCampaignParams,
  validateCreateCampaign,
  validateUpdateCampaign,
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

module.exports = router;
