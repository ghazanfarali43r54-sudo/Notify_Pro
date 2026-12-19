
const User = require("../models/User");
const { getPlan } = require("../config/subscriptionPlans");

const subscriptionContextMiddleware = async (req, res, next) => {
  try {
    if (!req.notifyApp?.userId) {
      return res.status(500).json({
        success: false,
        message: "Application account context is missing",
      });
    }

    const user = await User.findById(req.notifyApp.userId).select(
      "status subscription"
    );

    if (!user || user.status !== "active") {
      return res.status(403).json({
        success: false,
        code: "ACCOUNT_INACTIVE",
        message: "Your account is unavailable.",
      });
    }

    const subscription = user.subscription || {};
    const now = new Date();

    let planKey = subscription.plan || "free";

    // Past-due accounts cannot use paid plan limits.
    if (subscription.status === "past_due") {
      return res.status(403).json({
        success: false,
        code: "SUBSCRIPTION_PAST_DUE",
        message: "Your subscription payment is overdue.",
      });
    }

    // Pending payment never grants paid access.
    if (subscription.status === "pending") {
      planKey = "free";
    }

    // A cancelled subscription retains access until its
    // scheduled renewal/expiry date.
    if (
      subscription.status === "cancelled" &&
      (
        !subscription.renewalDate ||
        new Date(subscription.renewalDate) <= now
      )
    ) {
      planKey = "free";
    }

    if (subscription.status === "expired") {
      planKey = "free";
    }

    const plan = getPlan(planKey);

    req.subscriptionUser = user;
    req.subscriptionPlan = plan;

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = subscriptionContextMiddleware;
