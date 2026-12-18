
const mongoose = require("mongoose");

const App = require("../models/App");
const ApiUsage = require("../models/ApiUsage");
const MonthlyApiUsage = require("../models/MonthlyApiUsage");
const AppError = require("../utils/AppError");

const getAppUsage = async (userId, appId, query = {}) => {
  if (!mongoose.Types.ObjectId.isValid(appId)) {
    throw new AppError("Invalid application ID", 400);
  }

  const app = await App.findOne({
    _id: appId,
    userId,
  }).select(
    "_id name monthlyQuota requestsPerMinute quotaWarningThreshold"
  );

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  const now = new Date();

  const currentPeriod = `${now.getUTCFullYear()}-${String(
    now.getUTCMonth() + 1
  ).padStart(2, "0")}`;

  const monthlyUsage = await MonthlyApiUsage.findOne({
    app: app._id,
    period: currentPeriod,
  }).lean();

  const parseDate = (value, endOfDay = false) => {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new AppError("Invalid date filter", 400);
    }

    if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      date.setHours(23, 59, 59, 999);
    }

    return date;
  };

  const to = parseDate(query.to, true) || now;

  const from =
    parseDate(query.from) ||
    new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);

  if (from > to) {
    throw new AppError(
      "Start date cannot be after end date",
      400
    );
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number(query.limit) || 20)
  );

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit)
  ) {
    throw new AppError("Invalid pagination values", 400);
  }

  const filter = {
    app: app._id,
    createdAt: {
      $gte: from,
      $lte: to,
    },
  };

  const [summaryResult, dailyStats, total, requests] =
    await Promise.all([
      ApiUsage.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            successfulRequests: {
              $sum: {
                $cond: [
                  { $lt: ["$statusCode", 400] },
                  1,
                  0,
                ],
              },
            },
            failedRequests: {
              $sum: {
                $cond: [
                  { $gte: ["$statusCode", 400] },
                  1,
                  0,
                ],
              },
            },
            averageResponseTime: {
              $avg: "$responseTimeMs",
            },
          },
        },
      ]),

      ApiUsage.aggregate([
        { $match: filter },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "UTC",
              },
            },
            totalRequests: { $sum: 1 },
            successfulRequests: {
              $sum: {
                $cond: [
                  { $lt: ["$statusCode", 400] },
                  1,
                  0,
                ],
              },
            },
            failedRequests: {
              $sum: {
                $cond: [
                  { $gte: ["$statusCode", 400] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      ApiUsage.countDocuments(filter),

      ApiUsage.find(filter)
        .select(
          "source method endpoint statusCode responseTimeMs createdAt"
        )
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

  const summary = summaryResult[0] || {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    averageResponseTime: 0,
  };

  const monthlyQuota = app.monthlyQuota || 10000;
  const used = monthlyUsage?.used || 0;

  return {
    application: {
      id: app._id,
      name: app.name,
    },

    range: {
      from,
      to,
    },

    summary: {
      totalRequests: summary.totalRequests,
      successfulRequests: summary.successfulRequests,
      failedRequests: summary.failedRequests,
      averageResponseTime: Math.round(
        summary.averageResponseTime || 0
      ),
    },

    quota: {
      period: currentPeriod,
      limit: monthlyQuota,
      used,
      remaining: Math.max(0, monthlyQuota - used),
      percentage: Math.round(
        (used / monthlyQuota) * 100
      ),
      warningThreshold: app.quotaWarningThreshold || 80,
      requestsPerMinute: app.requestsPerMinute || 60,
      resetAt: new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth() + 1,
          1
        )
      ),
    },

    dailyStats,

    requests,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

module.exports = {
  getAppUsage,
};
