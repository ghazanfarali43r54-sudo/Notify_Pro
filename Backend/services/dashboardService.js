  const App = require("../models/App");
const Subscriber = require("../models/Subscriber");
const Device = require("../models/Device");
const Campaign = require("../models/Campaign");

// Get dashboard overview for the logged-in customer
const getDashboardOverview = async (userId) => {
  // 1. Find only applications owned by this customer
  const apps = await App.find({ userId })
    .select("_id name status")
    .lean();

  const appIds = apps.map((app) => app._id);

  // No applications: return a consistent empty dashboard
  if (!appIds.length) {
    return {
      applications: {
        total: 0,
        active: 0,
        suspended: 0,
      },
      subscribers: {
        total: 0,
        active: 0,
        unsubscribed: 0,
      },
      devices: {
        total: 0,
        active: 0,
        inactive: 0,
      },
      campaigns: {
        total: 0,
        draft: 0,
        scheduled: 0,
        processing: 0,
        completed: 0,
        failed: 0,
        cancelled: 0,
        sent: 0,
        delivered: 0,
        failedDeliveries: 0,
        clicked: 0,
        opened: 0,
      },
      recentCampaigns: [],
      last7Days: [],
    };
  }

  // 2. Prepare last 7 days (including today, UTC)
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const startDate = new Date(today);
  startDate.setUTCDate(startDate.getUTCDate() - 6);

  // 3. Run independent database queries in parallel
  const [
    subscriberStats,
    deviceStats,
    campaignStats,
    recentCampaigns,
    createdActivity,
    completedActivity,
  ] = await Promise.all([
    // Subscriber statistics
    Subscriber.aggregate([
      {
        $match: {
          app: { $in: appIds },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: {
            $sum: {
              $cond: [{ $eq: ["$status", "active"] }, 1, 0],
            },
          },
          unsubscribed: {
            $sum: {
              $cond: [{ $eq: ["$status", "unsubscribed"] }, 1, 0],
            },
          },
        },
      },
    ]),

    // Device statistics
    Device.aggregate([
      {
        $match: {
          app: { $in: appIds },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: {
            $sum: {
              $cond: [{ $eq: ["$status", "active"] }, 1, 0],
            },
          },
          inactive: {
            $sum: {
              $cond: [{ $eq: ["$status", "inactive"] }, 1, 0],
            },
          },
        },
      },
    ]),

    // Campaign statistics
    Campaign.aggregate([
      {
        $match: {
          app: { $in: appIds },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },

          draft: {
            $sum: {
              $cond: [{ $eq: ["$status", "draft"] }, 1, 0],
            },
          },
          scheduled: {
            $sum: {
              $cond: [{ $eq: ["$status", "scheduled"] }, 1, 0],
            },
          },
          processing: {
            $sum: {
              $cond: [{ $eq: ["$status", "processing"] }, 1, 0],
            },
          },
          completed: {
            $sum: {
              $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
            },
          },
          failed: {
            $sum: {
              $cond: [{ $eq: ["$status", "failed"] }, 1, 0],
            },
          },
          cancelled: {
            $sum: {
              $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0],
            },
          },

          sent: {
            $sum: { $ifNull: ["$statistics.sent", 0] },
          },
          delivered: {
            $sum: { $ifNull: ["$statistics.delivered", 0] },
          },
          failedDeliveries: {
            $sum: { $ifNull: ["$statistics.failed", 0] },
          },
          clicked: {
            $sum: { $ifNull: ["$statistics.clicked", 0] },
          },
          opened: {
            $sum: { $ifNull: ["$statistics.opened", 0] },
          },
        },
      },
    ]),

    // Latest 5 campaigns across customer's applications
    Campaign.find({
      app: { $in: appIds },
    })
      .select(
        "name title status channels statistics scheduledAt createdAt completedAt"
      )
      .populate("app", "name")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),

    // Campaigns created per day
    Campaign.aggregate([
      {
        $match: {
          app: { $in: appIds },
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: "UTC",
            },
          },
          campaigns: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),

    // Sent notifications per campaign completion day
    Campaign.aggregate([
      {
        $match: {
          app: { $in: appIds },
          status: "completed",
          completedAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$completedAt",
              timezone: "UTC",
            },
          },
          sent: {
            $sum: { $ifNull: ["$statistics.sent", 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  // 4. Prepare empty defaults when a collection has no records
  const subscribers = subscriberStats[0] || {
    total: 0,
    active: 0,
    unsubscribed: 0,
  };

  const devices = deviceStats[0] || {
    total: 0,
    active: 0,
    inactive: 0,
  };

  const campaigns = campaignStats[0] || {
    total: 0,
    draft: 0,
    scheduled: 0,
    processing: 0,
    completed: 0,
    failed: 0,
    cancelled: 0,
    sent: 0,
    delivered: 0,
    failedDeliveries: 0,
    clicked: 0,
    opened: 0,
  };

  // 5. Build all 7 days, including days with zero activity
  const createdMap = new Map(
    createdActivity.map((item) => [item._id, item.campaigns])
  );

  const sentMap = new Map(
    completedActivity.map((item) => [item._id, item.sent])
  );

  const last7Days = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(startDate);
    date.setUTCDate(date.getUTCDate() + i);

    const dateKey = date.toISOString().slice(0, 10);

    last7Days.push({
      date: dateKey,
      campaigns: createdMap.get(dateKey) || 0,
      sent: sentMap.get(dateKey) || 0,
    });
  }

  // 6. Return dashboard data
  return {
    applications: {
      total: apps.length,
      active: apps.filter((app) => app.status === "active").length,
      suspended: apps.filter((app) => app.status === "suspended").length,
    },
    subscribers: {
      total: subscribers.total,
      active: subscribers.active,
      unsubscribed: subscribers.unsubscribed,
    },
    devices: {
      total: devices.total,
      active: devices.active,
      inactive: devices.inactive,
    },
    campaigns: {
      total: campaigns.total,
      draft: campaigns.draft,
      scheduled: campaigns.scheduled,
      processing: campaigns.processing,
      completed: campaigns.completed,
      failed: campaigns.failed,
      cancelled: campaigns.cancelled,
      sent: campaigns.sent,
      delivered: campaigns.delivered,
      failedDeliveries: campaigns.failedDeliveries,
      clicked: campaigns.clicked,
      opened: campaigns.opened,
    },
    recentCampaigns,
    last7Days,
  };
};

module.exports = {
  getDashboardOverview,
};