const MonthlyApiUsage = require("../models/MonthlyApiUsage");

const getCurrentPeriod = () => {
  const now = new Date();

  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(
    2,
    "0",
  )}`;
};

const getNextMonthReset = () => {
  const now = new Date();

  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
};

const monthlyQuotaMiddleware = async (req, res, next) => {
  try {
    const app = req.notifyApp;

    if (!app) {
      return res.status(500).json({
        success: false,
        message: "Application authentication context is missing",
      });
    }

    const monthlyQuota = app.monthlyQuota || 10000;
    const warningThreshold = app.quotaWarningThreshold || 80;
    const period = getCurrentPeriod();

    // Ensure monthly counter exists.
    try {
      await MonthlyApiUsage.updateOne(
        {
          app: app._id,
          period,
        },
        {
          $setOnInsert: {
            used: 0,
          },
        },
        {
          upsert: true,
        },
      );
    } catch (error) {
      // Another simultaneous request may have created this record.
      if (error.code !== 11000) {
        throw error;
      }
    }

    // Atomically reserve one request.
    const usage = await MonthlyApiUsage.findOneAndUpdate(
      {
        app: app._id,
        period,
        used: { $lt: monthlyQuota },
      },
      {
        $inc: { used: 1 },
      },
      {
        returnDocument: "after",
      },
      {
        new: true,
      },
    );

    const resetAt = getNextMonthReset();

    res.set("X-Notify-Quota-Limit", String(monthlyQuota));
    res.set("X-Notify-Quota-Reset", resetAt.toISOString());

    if (!usage) {
      const currentUsage = await MonthlyApiUsage.findOne({
        app: app._id,
        period,
      }).lean();

      const actualUsed = currentUsage?.used || monthlyQuota;

      res.set("X-Notify-Quota-Used", String(actualUsed));
      res.set("X-Notify-Quota-Remaining", "0");
      res.set(
        "X-Notify-Quota-Percentage",
        String(Math.round((actualUsed / monthlyQuota) * 100)),
      );

      return res.status(429).json({
        success: false,
        code: "MONTHLY_QUOTA_EXCEEDED",
        message: "Your application's monthly API quota has been exceeded.",
        quota: {
          limit: monthlyQuota,
          used: actualUsed,
          remaining: 0,
          percentage: Math.round((actualUsed / monthlyQuota) * 100),
          resetAt,
        },
      });
    }

    const remaining = Math.max(0, monthlyQuota - usage.used);
    const percentage = Math.round((usage.used / monthlyQuota) * 100);

    res.set("X-Notify-Quota-Used", String(usage.used));
    res.set("X-Notify-Quota-Remaining", String(remaining));
    res.set("X-Notify-Quota-Percentage", String(percentage));

    const warningReached = percentage >= warningThreshold;

    if (warningReached) {
      res.set("X-Notify-Quota-Warning", "true");
    }

    req.apiQuota = {
      limit: monthlyQuota,
      used: usage.used,
      remaining,
      percentage,
      warning: warningReached,
      resetAt,
    };

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = monthlyQuotaMiddleware;
