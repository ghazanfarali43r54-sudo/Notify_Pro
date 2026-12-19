const AccountMonthlyApiUsage = require(
  "../models/AccountMonthlyApiUsage"
);

const getCurrentPeriod = () => {
  const now = new Date();

  return `${now.getUTCFullYear()}-${String(
    now.getUTCMonth() + 1
  ).padStart(2, "0")}`;
};

const getNextMonthReset = () => {
  const now = new Date();

  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  );
};

const accountMonthlyQuotaMiddleware = async (req, res, next) => {
  try {
    const user = req.subscriptionUser;
    const plan = req.subscriptionPlan;

    if (!user || !plan) {
      return res.status(500).json({
        success: false,
        message: "Subscription context is missing",
      });
    }

    const period = getCurrentPeriod();
    const limit = plan.monthlyRequests;
    const resetAt = getNextMonthReset();

    // Ensure account usage document exists.
    try {
      await AccountMonthlyApiUsage.updateOne(
        {
          user: user._id,
          period,
        },
        {
          $setOnInsert: {
            used: 0,
          },
        },
        {
          upsert: true,
        }
      );
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }
    }

    // Atomically reserve one account-level request.
    const usage = await AccountMonthlyApiUsage.findOneAndUpdate(
      {
        user: user._id,
        period,
        used: { $lt: limit },
      },
      {
        $inc: { used: 1 },
      },
      {
        returnDocument: "after",
      }
    );

    if (!usage) {
      const currentUsage = await AccountMonthlyApiUsage.findOne({
        user: user._id,
        period,
      }).lean();

      const used = currentUsage?.used || limit;

      res.set("X-Notify-Account-Quota-Limit", String(limit));
      res.set("X-Notify-Account-Quota-Used", String(used));
      res.set("X-Notify-Account-Quota-Remaining", "0");
      res.set("X-Notify-Account-Quota-Reset", resetAt.toISOString());

      return res.status(429).json({
        success: false,
        code: "ACCOUNT_MONTHLY_QUOTA_EXCEEDED",
        message:
          "Your account's monthly API request limit has been reached. Upgrade your plan to continue.",
        quota: {
          plan: plan.key,
          limit,
          used,
          remaining: 0,
          percentage: Math.round((used / limit) * 100),
          resetAt,
        },
      });
    }

    const remaining = Math.max(0, limit - usage.used);
    const percentage = Math.round((usage.used / limit) * 100);
    const warning = percentage >= plan.warningThreshold;

    res.set("X-Notify-Account-Quota-Limit", String(limit));
    res.set("X-Notify-Account-Quota-Used", String(usage.used));
    res.set("X-Notify-Account-Quota-Remaining", String(remaining));
    res.set("X-Notify-Account-Quota-Percentage", String(percentage));
    res.set("X-Notify-Account-Quota-Reset", resetAt.toISOString());

    if (warning) {
      res.set("X-Notify-Account-Quota-Warning", "true");
    }

    req.accountApiQuota = {
      plan: plan.key,
      limit,
      used: usage.used,
      remaining,
      percentage,
      warning,
      warningThreshold: plan.warningThreshold,
      resetAt,
    };

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = accountMonthlyQuotaMiddleware;