const Campaign = require("../models/Campaign");
const App = require("../models/App");
const { sendCampaign } = require("./campaignDeliveryService");

let schedulerInterval = null;
let isRunning = false;

const processDueCampaigns = async () => {
  if (isRunning) return;

  isRunning = true;

  try {

    const now = new Date();

    // Get IDs of active applications
    const activeApps = await App.find({
      status: "active",
    })
      .select("_id")
      .lean();

    const activeAppIds = activeApps.map((app) => app._id);

    // Find due campaigns only for active applications
    const dueCampaigns = await Campaign.find({
      app: { $in: activeAppIds },
      status: "scheduled",
      scheduledAt: { $lte: now },
    })
      .select("_id app createdBy scheduledAt")
      .sort({ scheduledAt: 1 })
      .limit(50)
      .lean();

    if (dueCampaigns.length > 0) {
      console.log(`Scheduler: ${dueCampaigns.length} due campaign(s) found.`);
    }

    for (const campaign of dueCampaigns) {
      try {
        // console.log("Scheduler: Sending campaign:", campaign._id);

        await sendCampaign(campaign.createdBy, campaign.app, campaign._id);

        // console.log("Scheduler: Campaign completed:", campaign._id);
      } catch (error) {
        console.error(
          "Scheduler: Campaign processing error:",
          campaign._id,
          error.message
        );
      }
    }
  } catch (error) {
    console.error("Campaign scheduler error:", error.message);
  } finally {
    isRunning = false;
  }
};

const startCampaignScheduler = () => {
  if (schedulerInterval) return;

  // console.log("Campaign scheduler started. Checking every 15 seconds.");

  // Process already-due campaigns on startup.
  processDueCampaigns();

  schedulerInterval = setInterval(processDueCampaigns, 15000);
};

module.exports = { startCampaignScheduler };
