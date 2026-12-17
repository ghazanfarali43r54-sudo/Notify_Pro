
const Campaign = require("../models/Campaign");
const App = require("../models/App");
const { sendCampaign } = require("./campaignDeliveryService");
const { processRetryQueue } = require("./campaignRetryService");

let schedulerInterval = null;
let isRunning = false;

const processDueCampaigns = async () => {
  if (isRunning) return;

  isRunning = true;

  try {
    const now = new Date();

    const activeApps = await App.find({
      status: "active",
    })
      .select("_id")
      .lean();

    const activeAppIds = activeApps.map((app) => app._id);

    const dueCampaigns = await Campaign.find({
      app: { $in: activeAppIds },
      status: "scheduled",
      scheduledAt: { $lte: now },
    })
      .select("_id app createdBy scheduledAt")
      .sort({ scheduledAt: 1 })
      .limit(50)
      .lean();

    for (const campaign of dueCampaigns) {
      try {
        await sendCampaign(
          campaign.createdBy,
          campaign.app,
          campaign._id
        );
      } catch (error) {
        console.error(
          "Scheduler campaign error:",
          campaign._id,
          error.message
        );
      }
    }

    // Process pending and retrying device deliveries.
    await processRetryQueue();
  } catch (error) {
    console.error("Campaign scheduler error:", error.message);
  } finally {
    isRunning = false;
  }
};

const startCampaignScheduler = () => {
  if (schedulerInterval) return;

  console.log("Campaign scheduler and retry worker started.");

  processDueCampaigns();

  schedulerInterval = setInterval(processDueCampaigns, 5000);
};

module.exports = {
  startCampaignScheduler,
};
